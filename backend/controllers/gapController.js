const User = require("../models/User");
const {
  resolveTargetRole,
  normalizeTargetRole,
  getRoleSkills,
  getJobSkills,
  analyzeRoleGap,
  detectRole,
} = require("../utils/skillExtractor");
const { resolveRoleSkills } = require("../services/roleSkillService");
const { getLlmConfig } = require("../llm/groqClient");
const { analyzeResumeWithLLM } = require("../llm/resumeLlmAnalyzer");
const { buildAnalysisId } = require("../utils/analysisId");
const {
  analyzeSkillGapWithAI,
  cacheRoleSkills,
  mergeUniqueSkills,
} = require("../services/gapAnalysisService");

const MAX_RETURNED_JD_CHARS = 6000;

function sameRole(first, second) {
  return String(first || "").trim().toLowerCase() ===
    String(second || "").trim().toLowerCase();
}

/**
 * Makes the role chosen for this analysis the user's current target role.
 * Without this, a role-only re-analysis (no new resume upload) would update
 * the analysis result while the interview flow kept using the previous role.
 * Role skills are replaced (or cleared for custom roles) when the role changes
 * so they are regenerated for the new role instead of leaking across roles.
 */
async function persistRequestedTargetRole(user, requestedRole, analysisRole) {
  const requested = resolveTargetRole(requestedRole);
  const nextRole = resolveTargetRole(analysisRole);

  if (!requested || !nextRole) return;
  if (sameRole(user?.targetRole, nextRole)) return;

  const canonicalRole = normalizeTargetRole(nextRole);
  const nextSkills = canonicalRole ? getRoleSkills(canonicalRole) : [];
  const nextSkillsSource = canonicalRole ? "predefined" : "";

  try {
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          targetRole: nextRole,
          targetRoleSkills: nextSkills,
          targetRoleSkillsSource: nextSkillsSource,
        },
      }
    );

    user.targetRole = nextRole;
    user.targetRoleSkills = nextSkills;
    user.targetRoleSkillsSource = nextSkillsSource;
  } catch (err) {
    console.error("persistRequestedTargetRole error:", err.message);
  }
}

/* -------------------------------------------------------------------------
   POST /api/resume/analyze  (protected)
   Body: { "jobDescription": "optional", "targetRole": "optional override" }

   Response contract:
   {
     analysisId,
     matchPercentage,
     readinessScore,
     matched: string[],
     missing: string[],
     missingSkills: [{ skill, severity, reason }],
     targetRole,
     jobDescription
   }

   Roadmap generation is a separate endpoint so analyzing a resume does not
   spend a roadmap request or generate a plan.
   ------------------------------------------------------------------------- */
async function analyzeGap(req, res) {
  const jobDescription =
    typeof req.body?.jobDescription === "string"
      ? req.body.jobDescription.trim()
      : "";
  const requestedRole =
    typeof req.body?.targetRole === "string" ? req.body.targetRole.trim() : "";

  try {
    const user = await User.findById(req.user.id).select(
      "resumeSkills skills targetRole targetRoleSkills targetRoleSkillsSource resumeText predictedRoles"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const resumeSkills =
      Array.isArray(user.resumeSkills) && user.resumeSkills.length > 0
        ? user.resumeSkills
        : Array.isArray(user.skills)
          ? user.skills
          : [];
    const resumeText = typeof user.resumeText === "string" ? user.resumeText : "";
    const hasResumeText = resumeText.trim().length > 0;

    if (!hasResumeText && resumeSkills.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Upload a resume before running a skill-gap analysis.",
      });
    }

    const targetRole =
      resolveTargetRole(requestedRole) || resolveTargetRole(user.targetRole);
    const detectedRole = detectRole(jobDescription);
    const analysisRole = targetRole || detectedRole || "";
    const analysisRoleLabel = analysisRole || "the target role";
    const returnedJobDescription = jobDescription.slice(
      0,
      MAX_RETURNED_JD_CHARS
    );
    const analysisId = buildAnalysisId({
      resumeText,
      resumeSkills,
      targetRole: analysisRole,
      jobDescription: returnedJobDescription,
    });
    const storedPredictedRoles = Array.isArray(user.predictedRoles)
      ? user.predictedRoles
      : [];

    // Primary path: Zero-hallucination LLM analysis over full resumeText,
    // anchoring on targetRole and incorporating jobDescription when provided.
    if (hasResumeText && getLlmConfig().apiKey && (analysisRole || jobDescription)) {
      const llmAnalysis = await analyzeResumeWithLLM({
        resumeText,
        resumeSkills,
        targetRole: analysisRoleLabel,
        jobDescription,
      });

      if (llmAnalysis?.ok) {
        const mergedResumeSkills = mergeUniqueSkills(
          resumeSkills,
          llmAnalysis.matched
        );
        const analysisSource = jobDescription ? "jobDescription" : "targetRole";

        await persistRequestedTargetRole(user, requestedRole, analysisRole);

        return res.status(200).json({
          success: true,
          data: {
            matched: llmAnalysis.matched,
            missing: llmAnalysis.missing,
            matchPercentage: llmAnalysis.matchPercentage,
            readinessScore: llmAnalysis.readinessScore,
            missingSkills: llmAnalysis.missingSkills,
            missingSkillDetails: llmAnalysis.missingSkills,
            missingSkillNames: llmAnalysis.missing,
            analysisId,
            analysis: {
              summary: llmAnalysis.summary,
              source: "ai",
              model: llmAnalysis.model || null,
            },
            targetRole: analysisRole || null,
            jobDescription: returnedJobDescription,
            requiredSkills: llmAnalysis.requiredSkills,
            requiredSkillsSource: "ai",
            roleSkillsModel: llmAnalysis.model || null,
            source: analysisSource,
            jobSkills: jobDescription ? llmAnalysis.requiredSkills : [],
            resumeSkills: mergedResumeSkills,
            matchedSkills: llmAnalysis.matched,
            extractedJdSkills: llmAnalysis.requiredSkills,
            predictedRoles: llmAnalysis.predictedRoles?.length
              ? llmAnalysis.predictedRoles
              : storedPredictedRoles,
            matchedDetails: llmAnalysis.matchedDetails || [],
            evidenceVerified: true,
            usedJobDescription: Boolean(jobDescription),
          },
        });
      }
    }

    // Deterministic rule-based fallback when LLM is not configured or fails.
    let requiredSkills = [];
    let requiredSkillsSource = "targetRole";
    let roleSkillsModel = null;
    let roleProfileForCache = null;
    let source = "targetRole";
    let jobSkills = [];

    if (jobDescription) {
      jobSkills = getJobSkills(jobDescription);
      if (jobSkills.length > 0) {
        requiredSkills = jobSkills;
        requiredSkillsSource = "jobDescription";
        source = "jobDescription";
      }
    }

    if (requiredSkills.length === 0 && analysisRole) {
      const roleProfile = await resolveRoleSkills({
        role: analysisRole,
        user,
      });
      requiredSkills = roleProfile.skills;
      requiredSkillsSource = roleProfile.source;
      roleSkillsModel = roleProfile.model || null;
      roleProfileForCache = roleProfile;
      source = "targetRole";
    }

    if (requiredSkills.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "Select a target role or provide a job description with recognized skills.",
      });
    }

    await persistRequestedTargetRole(user, requestedRole, analysisRole);

    if (roleProfileForCache) {
      await cacheRoleSkills(user, targetRole, roleProfileForCache);
    }

    const gap = analyzeRoleGap(resumeSkills, requiredSkills);

    const details = await analyzeSkillGapWithAI({
      role: analysisRoleLabel,
      resumeSkills,
      requiredSkills,
      resumeText,
      gap,
    });

    return res.status(200).json({
      success: true,
      data: {
        // Required contract: matched, missing, matchPercentage, readinessScore.
        ...gap,
        missingSkills: details.missingSkills,
        missingSkillDetails: details.missingSkills,
        missingSkillNames: gap.missing,
        analysisId,
        analysis: {
          summary: details.summary,
          source: details.source,
          model: details.model || null,
        },
        targetRole: analysisRole || null,
        jobDescription: returnedJobDescription,
        requiredSkills,
        requiredSkillsSource,
        roleSkillsModel,
        source,
        jobSkills,
        resumeSkills,
        // Backwards-compatible aliases for the previous frontend.
        matchedSkills: gap.matched,
        extractedJdSkills: requiredSkills,
        predictedRoles: storedPredictedRoles,
        matchedDetails: [],
        evidenceVerified: false,
        usedJobDescription: Boolean(jobDescription),
      },
    });
  } catch (err) {
    console.error("analyzeGap error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not analyse the skill gap. Please try again.",
    });
  }
}

module.exports = { analyzeGap };
