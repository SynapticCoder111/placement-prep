const User = require("../models/User");
const {
  extractSkills,
  normalizeTargetRole,
  resolveTargetRole,
  detectRole,
} = require("../utils/skillExtractor");
const { resolveRoleSkills } = require("./roleSkillService");
const { callLlmJson, getLlmConfig } = require("../llm/groqClient");
const { INTERVIEW_EVAL_SCHEMA } = require("../constants/aiSchemas");
const {
  INTERVIEW_SCORE_MAX,
  INTERVIEW_LLM_SCORE_MAX,
} = require("../constants/score");
const { normalizeScore } = require("../utils/score");
const {
  ROLE_QUESTIONS,
  ROLE_TOPICS,
  DEFAULT_ROLE,
} = require("../constants/interviewQuestions");

const MAX_STORED_SCORES = 20;

function resolveRole(requestedRole, storedRole) {
  // The role requested for this interview must win over the stored profile.
  // Newer preset roles (for example Data Scientist) are intentionally not in
  // ROLE_ALIASES, so checking the stored role first would silently replace
  // them with the previous saved role.
  return (
    normalizeTargetRole(requestedRole) ||
    detectRole(requestedRole) ||
    resolveTargetRole(requestedRole) ||
    normalizeTargetRole(storedRole) ||
    detectRole(storedRole) ||
    resolveTargetRole(storedRole) ||
    DEFAULT_ROLE
  );
}

function topicsForRole(role, roleSkills = []) {
  if (ROLE_TOPICS[role]) return ROLE_TOPICS[role];

  const customTopics = roleSkills
    .filter((skill) => typeof skill === "string" && skill.trim())
    .slice(0, 3)
    .map((skill) => `${skill.trim()} fundamentals`);

  return customTopics.length ? customTopics : ROLE_TOPICS[DEFAULT_ROLE];
}

/**
 * Builds a small, role-specific question set for careers that do not have a
 * curated bank. The AI-generated (or fallback) skill profile is used as the
 * focus so the interview stays relevant to the selected career.
 */
function buildCustomRoleQuestions(role, roleSkills = []) {
  const label = role || "this";
  const focus = roleSkills
    .filter((skill) => typeof skill === "string" && skill.trim())
    .slice(0, 3)
    .map((skill) => skill.trim());

  let questions;

  if (focus.length > 0) {
    questions = [
      {
        type: "behavioral",
        question: `Tell me about a project where you used ${focus[0]}${focus[1] ? ` and ${focus[1]}` : ""} in the ${label} role. What was your approach, and what was the outcome?`,
      },
      {
        type: "technical",
        question: `How would you apply ${focus[0]} to solve a typical challenge in the ${label} role? Walk me through the trade-offs you would consider.`,
      },
      {
        type: "situational",
        question: `You are starting a new project in the ${label} role. How would you prioritize ${focus.join(", ")} during the first month?`,
      },
    ];
  } else {
    questions = [
      {
        type: "behavioral",
        question: `Tell me about a project that best demonstrates your readiness for the ${label} role. What did you do, and what was the result?`,
      },
      {
        type: "technical",
        question: `What are the core skills and tools a strong ${label} professional should master, and how have you applied them?`,
      },
      {
        type: "situational",
        question: `Describe a difficult situation you might face in the ${label} role and how you would handle it.`,
      },
    ];
  }

  const slug =
    String(role || "custom")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "custom";

  return questions.map((item, index) => ({
    id: `custom-${slug}-${index}`,
    ...item,
  }));
}

function normalizeTextArray(value, limit = 5) {
  return Array.isArray(value)
    ? value
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim())
        .slice(0, limit)
    : [];
}

function summarizeInterviewScores(rawScores) {
  // Scores are stored on the user without a role field, so this average spans
  // every stored mock interview. It is not filtered to the selected role.
  const scores = Array.isArray(rawScores)
    ? rawScores
        .map(Number)
        .filter(Number.isFinite)
        .map((score) => normalizeScore(score, INTERVIEW_SCORE_MAX))
    : [];

  const averageInterviewScore = scores.length
    ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
    : 0;

  return {
    interviewScores: scores,
    interviewCount: scores.length,
    averageInterviewScore,
    scoreMax: INTERVIEW_SCORE_MAX,
  };
}

/**
 * Used when no LLM key is configured: deterministic, cheap, offline feedback
 * so the endpoint is testable without spending credits.
 */
function mockEvaluation(question, answer, role, roleSkills = []) {
  const text = answer.trim();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasMetrics = /\d/.test(text);
  const hasStructure =
    /\b(first|then|finally|situation|task|action|result|because|therefore|challenge)\b/i.test(
      text
    );
  const mentionsTools = extractSkills(text).length > 0;

  let score = 45;
  if (wordCount >= 40) score += 15;
  if (wordCount >= 90) score += 10;
  if (hasMetrics) score += 10;
  if (hasStructure) score += 10;
  if (mentionsTools) score += 5;
  score = Math.min(95, Math.max(30, score));

  const strengths = [];
  const improvements = [];
  const recommendedTopics = [];

  if (wordCount >= 60) {
    strengths.push("Your answer has enough detail to show how you think.");
  } else {
    improvements.push("Expand the answer with one concrete example and its outcome.");
    recommendedTopics.push("Structuring detailed technical answers");
  }

  if (hasStructure) {
    strengths.push("The answer is structured, which makes it easy to follow.");
  } else {
    improvements.push("Use STAR: situation, task, action, result.");
    recommendedTopics.push("STAR answer structure");
  }

  if (hasMetrics) {
    strengths.push("You back up your claims with measurable results.");
  } else {
    improvements.push("Add numbers or metrics so your impact is concrete.");
    recommendedTopics.push("Quantifying impact with metrics");
  }

  if (mentionsTools) {
    strengths.push("You connect the answer to relevant tools and technologies.");
  } else {
    improvements.push("Name the specific tools or technologies you used.");
    recommendedTopics.push("Role-specific tools and trade-offs");
  }

  if (!improvements.length) {
    improvements.push("Close with what you would do differently next time.");
  }

  if (!strengths.length) {
    strengths.push("You answered the question directly.");
  }

  for (const topic of topicsForRole(role, roleSkills)) {
    if (!recommendedTopics.includes(topic) && recommendedTopics.length < 4) {
      recommendedTopics.push(topic);
    }
  }

  return {
    score,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 4),
    recommendedTopics: recommendedTopics.slice(0, 4),
  };
}

/**
 * Normalizes the evaluator output into the public 0-100 interview contract.
 *
 * The LLM is prompted to return a 0-10 score, so its source scale is explicit.
 * Passing a different sourceMax is reserved for tests or future evaluators
 * whose scale is known. Do not infer the scale from the value: an 8 from a
 * 0-10 evaluator becomes 80, while an 8 from a 0-100 evaluator stays 8.
 */
function normalizeEvaluation(
  raw,
  role,
  roleSkills = [],
  sourceMax = INTERVIEW_LLM_SCORE_MAX
) {
  const score = normalizeScore(raw?.score, sourceMax);
  const recommendedTopics = normalizeTextArray(raw?.recommendedTopics);

  return {
    score,
    strengths: normalizeTextArray(raw?.strengths),
    improvements: normalizeTextArray(raw?.improvements),
    recommendedTopics: recommendedTopics.length
      ? recommendedTopics
      : topicsForRole(role, roleSkills),
  };
}

async function recordInterviewScore(userId, score) {
  const safeScore = normalizeScore(score, INTERVIEW_SCORE_MAX);

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $push: {
        interviewScores: {
          $each: [safeScore],
          $slice: -MAX_STORED_SCORES,
        },
      },
    },
    { returnDocument: "after", runValidators: true }
  )
    .select("interviewScores")
    .lean();

  return summarizeInterviewScores(user?.interviewScores);
}

/* -------------------------------------------------------------------------
   GET /api/ai/question?role=Frontend%20Developer&excludeId=...
   Protected. Uses the saved targetRole by default.
   ------------------------------------------------------------------------- */
async function getInterviewQuestion(req, res) {
  const requestedRole =
    typeof req.query.role === "string" ? req.query.role.trim() : "";
  const excludeId =
    typeof req.query.excludeId === "string" ? req.query.excludeId.trim() : "";

  try {
    const user = await User.findById(req.user.id).select(
      "targetRole targetRoleSkills targetRoleSkillsSource"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const role = resolveRole(requestedRole, user.targetRole);
    let roleSkills = normalizeTextArray(user.targetRoleSkills, 10);

    // Custom careers do not have a curated bank. Use the saved AI-generated
    // skill profile (or generate it now for older accounts) to build questions.
    if (!ROLE_QUESTIONS[role]) {
      const profile = await resolveRoleSkills({ role, user });
      roleSkills = profile.skills;

      const storedSkills = Array.isArray(user.targetRoleSkills)
        ? user.targetRoleSkills
        : [];
      const storedSource =
        typeof user.targetRoleSkillsSource === "string"
          ? user.targetRoleSkillsSource
          : "";

      if (
        profile.skills.length > 0 &&
        (storedSkills.length === 0 ||
          (profile.source === "ai" && storedSource !== "ai"))
      ) {
        await User.updateOne(
          { _id: user._id },
          {
            $set: {
              targetRoleSkills: profile.skills,
              targetRoleSkillsSource: profile.source,
            },
          }
        ).catch((err) =>
          console.error("cache custom role skills error:", err.message)
        );
      }
    }

    const bank =
      ROLE_QUESTIONS[role] || buildCustomRoleQuestions(role, roleSkills);
    const eligible = excludeId
      ? bank.filter((item) => item.id !== excludeId)
      : bank;
    const pool = eligible.length > 0 ? eligible : bank;
    const selected = pool[Math.floor(Math.random() * pool.length)];

    return res.status(200).json({
      success: true,
      data: { ...selected, role },
    });
  } catch (err) {
    console.error("getInterviewQuestion error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not load an interview question. Please try again.",
    });
  }
}

/* -------------------------------------------------------------------------
   GET /api/ai/stats  (protected)
   Returns the stored interview score history for the dashboard.
   ------------------------------------------------------------------------- */
async function getInterviewStats(req, res) {
  try {
    const user = await User.findById(req.user.id).select("interviewScores");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      data: summarizeInterviewScores(user.interviewScores),
    });
  } catch (err) {
    console.error("getInterviewStats error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not load interview statistics.",
    });
  }
}

function buildEvaluationSystemPrompt(role, roleSkills = []) {
  const skillContext = roleSkills.length
    ? ` Key role skills: ${roleSkills.join(", ")}.`
    : "";

  return (
    `You are an interview coach for ${role} candidates. ` +
    `Evaluate the answer fairly and specifically.${skillContext} ` +
    "Score the answer from 0 to 10, where 0 is completely inadequate and 10 is exceptional. " +
    "Use the full scale: 9-10 excellent, 7-8 strong, 5-6 adequate, 3-4 weak, 0-2 poor. " +
    "If the question asks about Swift or Kotlin, an answer that correctly explains or uses either language alone fully satisfies the language requirement. " +
    "Do not require a comparison, do not lower the score for omitting the other language, and do not list the missing comparison as an improvement. " +
    "If you mention the other language, put it in recommendedTopics as optional learning, not in improvements. " +
    "The score must be a number from 0 to 10. " +
    "Return JSON: {score: number, strengths: string[], improvements: string[], recommendedTopics: string[]}."
  );
}

function buildEvaluationUserContent(role, question, answer) {
  const languageNote = /\b(swift|kotlin)\b/i.test(question)
    ? "\n\nRubric note: A Kotlin-only or Swift-only answer fully satisfies the language requirement. " +
      "A comparison is optional; do not reduce the score for omitting it. " +
      "Put any mention of the other language in recommendedTopics, not improvements."
    : "";

  return (
    [`Role: ${role}`, `Question: ${question}`, `Answer: ${answer}`].join(
      "\n\n"
    ) + languageNote
  );
}

/* -------------------------------------------------------------------------
   POST /api/ai/evaluate  (protected)
   Body: { "question": "...", "answer": "...", "role": "optional" }
   Returns { score, strengths, improvements, recommendedTopics } plus
   the updated average score used by the dashboard. Scores are always 0-100.
   ------------------------------------------------------------------------- */
async function evaluateAnswer(req, res) {
  const question =
    typeof req.body.question === "string" ? req.body.question.trim() : "";
  const answer =
    typeof req.body.answer === "string" ? req.body.answer.trim() : "";
  const requestedRole =
    typeof req.body.role === "string" ? req.body.role.trim() : "";

  if (!question || !answer) {
    return res.status(400).json({
      success: false,
      message: "Both question and answer are required.",
    });
  }

  try {
    const user = await User.findById(req.user.id).select(
      "targetRole targetRoleSkills"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const role = resolveRole(requestedRole, user.targetRole);
    const roleSkills = normalizeTextArray(user.targetRoleSkills, 10);
    const llmConfig = getLlmConfig();
    let evaluation;
    let mock = false;

    // No key configured: return a mock so the flow still works end to end.
    if (!llmConfig.apiKey) {
      evaluation = mockEvaluation(question, answer, role, roleSkills);
      mock = true;
    } else {
      const llmRes = await callLlmJson({
        schemaName: "interview_evaluation",
        schema: INTERVIEW_EVAL_SCHEMA,
        maxTokens: 700,
        temperature: 0.2,
        reasoningEffort: "low",
        messages: [
          {
            role: "system",
            content: buildEvaluationSystemPrompt(role, roleSkills),
          },
          {
            role: "user",
            content: buildEvaluationUserContent(role, question, answer),
          },
        ],
      });

      if (!llmRes.ok || !llmRes.data) {
        console.error("evaluateAnswer error:", llmRes.error);
        const status = llmRes.status;

        if (status === 401) {
          return res.status(502).json({
            success: false,
            message: "The configured LLM API key was rejected.",
          });
        }
        if (status === 429) {
          return res.status(503).json({
            success: false,
            message: "The AI service is rate-limited. Please try again shortly.",
          });
        }
        if (/timeout|ECONNABORTED|ETIMEDOUT/i.test(String(llmRes.error || ""))) {
          return res.status(504).json({
            success: false,
            message: "The AI service took too long to respond.",
          });
        }

        return res.status(502).json({
          success: false,
          message: "Could not reach the AI service. Please try again.",
        });
      }

      evaluation = normalizeEvaluation(llmRes.data, role, roleSkills);
    }

    let stats = {
      interviewScores: [],
      interviewCount: 0,
      averageInterviewScore: 0,
      scoreMax: INTERVIEW_SCORE_MAX,
    };

    try {
      stats = await recordInterviewScore(req.user.id, evaluation.score);
    } catch (err) {
      // The evaluation is still useful even if score history could not be saved.
      console.error("recordInterviewScore error:", err.message);
    }

    return res.status(200).json({
      success: true,
      mock,
      ...(mock
        ? {
            message:
              "GROQ_API_KEY / OPENAI_API_KEY is not set; returning a mock evaluation.",
          }
        : {}),
      data: {
        ...evaluation,
        role,
        ...stats,
        scoreMax: INTERVIEW_SCORE_MAX,
      },
    });
  } catch (err) {
    console.error("evaluateAnswer error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Could not evaluate the answer. Please try again.",
    });
  }
}

module.exports = {
  getInterviewQuestion,
  getInterviewStats,
  evaluateAnswer,
  // Exported for reuse/testing.
  resolveRole,
  summarizeInterviewScores,
  mockEvaluation,
  normalizeEvaluation,
  buildEvaluationSystemPrompt,
  buildEvaluationUserContent,
};
