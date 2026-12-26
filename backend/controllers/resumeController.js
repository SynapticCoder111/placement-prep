const fs = require("fs/promises");
const { PDFParse } = require("pdf-parse");
const User = require("../models/User");
const {
  extractSkills,
  resolveTargetRole,
  getJobSkills,
  analyzeRoleGap,
  buildMissingSkillDetails,
  detectRole,
} = require("../utils/skillExtractor");
const { resolveRoleSkills } = require("../services/roleSkillService");
const { getLlmConfig } = require("../llm/groqClient");
const {
  extractResumeProfileWithLLM,
  analyzeResumeWithLLM,
} = require("../llm/resumeLlmAnalyzer");
const { generateRoadmap: buildRoadmap } = require("../utils/roadmapGenerator");
const { generateRoadmapPlan } = require("../services/roadmapService");
const { cleanText, normalizeMissingInput } = require("../utils/textUtils");

const MAX_RESUME_CHARS = 200000;

// Delete the file once it has been parsed so resumes are not left on disk.
// Set to false if you also want to keep the original PDFs in uploads/.
const DELETE_FILE_AFTER_PARSE = true;

const DEFAULT_TARGET_ROLE = "Full Stack Developer";

/* -------------------------------------------------------------------------
   POST /api/resume/upload  (protected, multipart field: "resume")
   Optional multipart field: "targetRole"
   ------------------------------------------------------------------------- */
async function uploadResume(req, res) {
  const file = req.file;
  const userId = req.user?.id;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded. Attach a PDF using the field name 'resume'.",
    });
  }

  const rawTargetRole =
    typeof req.body?.targetRole === "string" ? req.body.targetRole.trim() : "";
  const targetRole = resolveTargetRole(rawTargetRole) || DEFAULT_TARGET_ROLE;

  try {
    const buffer = await fs.readFile(file.path);

    // The MIME type is client-supplied; every real PDF starts with "%PDF-".
    if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "That file is not a valid PDF.",
      });
    }

    const parser = new PDFParse({ data: buffer });
    let extracted = "";

    try {
      const result = await parser.getText();
      extracted = result?.text || "";
    } finally {
      await parser.destroy();
    }

    const resumeText = cleanText(extracted);

    if (!resumeText) {
      return res.status(422).json({
        success: false,
        message:
          "No text could be extracted. The PDF may be scanned or image-only; upload a text-based PDF.",
      });
    }

    const savedText = resumeText.slice(0, MAX_RESUME_CHARS);

    // Extract verified skills, predicted roles, and factual summary via LLM
    // when available, automatically falling back to deterministic extraction.
    const profile = await extractResumeProfileWithLLM({
      resumeText: savedText,
      targetRole,
    });
    const resumeSkills = Array.isArray(profile.skills)
      ? profile.skills
      : extractSkills(savedText);
    const predictedRoles = Array.isArray(profile.predictedRoles)
      ? profile.predictedRoles
      : [];
    const resumeSummary =
      typeof profile.experienceSummary === "string"
        ? profile.experienceSummary
        : "";

    // Preset roles reuse the curated profile. Unknown/custom roles get an
    // AI-generated profile, with a curated fallback when LLM is unavailable.
    const roleProfile = await resolveRoleSkills({ role: targetRole });
    const resolvedTargetRole = roleProfile.role || targetRole;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        resumeText: savedText,
        resumeSkills,
        // Legacy alias used by the dashboard's skills strip.
        skills: resumeSkills,
        predictedRoles,
        resumeSummary,
        targetRole: resolvedTargetRole,
        targetRoleSkills: roleProfile.skills,
        targetRoleSkillsSource: roleProfile.source,
      },
      { returnDocument: "after", runValidators: true }
    ).select(
      "name email skills resumeSkills predictedRoles resumeSummary targetRole targetRoleSkills targetRoleSkillsSource"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Resume uploaded and parsed successfully.",
      data: {
        fileName: file.originalname,
        characters: savedText.length,
        truncated: resumeText.length > MAX_RESUME_CHARS,
        targetRole: user.targetRole,
        targetRoleSkills: user.targetRoleSkills,
        targetRoleSkillsSource: user.targetRoleSkillsSource,
        resumeSkills: user.resumeSkills,
        // Legacy alias for the existing skills strip.
        skills: user.resumeSkills,
        predictedRoles: user.predictedRoles || [],
        resumeSummary: user.resumeSummary || "",
        extractionSource: profile.source || "rules",
        extractionModel: profile.model || null,
        preview: savedText.slice(0, 300),
      },
    });
  } catch (err) {
    console.error("uploadResume error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not process the resume. Please try again.",
    });
  } finally {
    if (DELETE_FILE_AFTER_PARSE) {
      await fs.unlink(file.path).catch(() => {});
    }
  }
}

/* -------------------------------------------------------------------------
   POST /api/resume/roadmap  (protected)
   Body: {
     "analysisId": "optional analysis identifier",
     "analysisSummary": "optional completed-analysis summary",
     "missingSkills": ["React"],          // reuse the completed analysis
     "jobDescription": "optional",
     "targetRole": "optional override"
   }

   missingSkills also accepts the detailed objects returned by
   /api/resume/analyze: [{ skill, severity, reason }].

   This endpoint is called only after the user explicitly requests a roadmap.
   It uses one roadmap-generation request and returns the saved-plan contract.

   Response:
   {
     analysisId,
     missingSkills: [{ skill, severity, reason }],
     roadmap: { month1: string[], month2: string[], month3: string[] },
     skillRoadmap: [{ skill, steps }] // legacy checklist
   }
   ------------------------------------------------------------------------- */
async function generateRoadmap(req, res) {
  const providedMissingSkills = Array.isArray(req.body?.missingSkills)
    ? normalizeMissingInput(req.body.missingSkills)
    : null;
  const jobDescription =
    typeof req.body?.jobDescription === "string"
      ? req.body.jobDescription.trim()
      : "";
  const requestedRole =
    typeof req.body?.targetRole === "string" ? req.body.targetRole.trim() : "";
  const analysisId =
    typeof req.body?.analysisId === "string" ? req.body.analysisId.trim() : "";
  const analysisSummary =
    typeof req.body?.analysisSummary === "string"
      ? req.body.analysisSummary.trim()
      : "";

  try {
    const user = await User.findById(req.user.id).select(
      "resumeSkills skills resumeText targetRole targetRoleSkills targetRoleSkillsSource"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const targetRole =
      resolveTargetRole(requestedRole) || resolveTargetRole(user.targetRole);

    let missingInput = [];
    let requiredSkills = [];
    let requiredSkillsSource = "provided";
    let roleSkillsModel = null;
    let source = "provided";

    if (providedMissingSkills !== null) {
      missingInput = providedMissingSkills;
    } else {
      const resumeSkills =
        Array.isArray(user.resumeSkills) && user.resumeSkills.length > 0
          ? user.resumeSkills
          : Array.isArray(user.skills)
            ? user.skills
            : [];
      const hasResumeText =
        typeof user.resumeText === "string" && user.resumeText.trim().length > 0;

      if (!hasResumeText && resumeSkills.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Upload a resume before generating a preparation roadmap.",
        });
      }

      const detectedRole = detectRole(jobDescription);
      const effectiveRole = targetRole || detectedRole || "";

      if (hasResumeText && getLlmConfig().apiKey && (effectiveRole || jobDescription)) {
        const llmAnalysis = await analyzeResumeWithLLM({
          resumeText: user.resumeText,
          resumeSkills,
          targetRole: effectiveRole || "the target role",
          jobDescription,
        });

        if (llmAnalysis?.ok) {
          missingInput = llmAnalysis.missingSkills;
          requiredSkills = llmAnalysis.requiredSkills;
          requiredSkillsSource = "ai";
          roleSkillsModel = llmAnalysis.model || null;
          source = jobDescription ? "jobDescription" : "targetRole";
        }
      }

      // Deterministic fallback when LLM is unavailable or no LLM result was produced.
      if (requiredSkills.length === 0) {
        if (jobDescription) {
          const jobSkills = getJobSkills(jobDescription);
          if (jobSkills.length > 0) {
            requiredSkills = jobSkills;
            requiredSkillsSource = "jobDescription";
            source = "jobDescription";
          }
        }

        if (requiredSkills.length === 0 && effectiveRole) {
          const roleProfile = await resolveRoleSkills({ role: effectiveRole, user });
          requiredSkills = roleProfile.skills;
          requiredSkillsSource = roleProfile.source;
          roleSkillsModel = roleProfile.model || null;
          source = "targetRole";
        }

        if (requiredSkills.length === 0) {
          return res.status(400).json({
            success: false,
            message:
              "Select a target role or provide a job description with recognized skills.",
          });
        }

        missingInput = analyzeRoleGap(resumeSkills, requiredSkills).missing;
      }
    }

    const missingSkills = buildMissingSkillDetails(
      missingInput,
      targetRole || ""
    );
    const missingSkillNames = missingSkills.map((item) => item.skill);
    const skillRoadmap = buildRoadmap(missingSkillNames);
    const plan = await generateRoadmapPlan({
      targetRole: targetRole || "",
      missingSkills,
      jobDescription,
      analysisSummary,
    });
    const roadmap = plan.roadmap;
    const totalSteps = ["month1", "month2", "month3"].reduce(
      (total, key) => total + roadmap[key].length,
      0
    );
    const roadmapSource =
      plan.source === "ai"
        ? "ai"
        : providedMissingSkills !== null
          ? "provided"
          : source;

    return res.status(200).json({
      success: true,
      data: {
        analysisId: analysisId || null,
        targetRole: targetRole || null,
        missingSkills,
        missingSkillNames,
        roadmap,
        // Legacy skill-by-skill checklist retained for older clients.
        skillRoadmap,
        totalSkills: missingSkills.length,
        totalSteps,
        source: roadmapSource,
        roadmapSource: plan.source,
        model: plan.model || null,
        provider: plan.provider || null,
        requiredSkills,
        requiredSkillsSource,
        roleSkillsModel,
      },
    });
  } catch (err) {
    console.error("generateRoadmap error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not generate your roadmap. Please try again.",
    });
  }
}

module.exports = { uploadResume, generateRoadmap };
