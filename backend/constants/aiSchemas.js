/**
 * Strict JSON schemas used for structured LLM output.
 *
 * Every object schema uses `additionalProperties: false` and lists every
 * property in `required`, which is required by Groq's strict json_schema mode.
 */

const GAP_ENRICHMENT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "missingSkills", "roadmap"],
  properties: {
    summary: { type: "string" },
    missingSkills: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["skill", "severity", "reason"],
        properties: {
          skill: { type: "string" },
          severity: { type: "string", enum: ["High", "Medium", "Low"] },
          reason: { type: "string" },
        },
      },
    },
    roadmap: {
      type: "object",
      additionalProperties: false,
      required: ["month1", "month2", "month3"],
      properties: {
        month1: { type: "array", items: { type: "string" } },
        month2: { type: "array", items: { type: "string" } },
        month3: { type: "array", items: { type: "string" } },
      },
    },
  },
};

const INTERVIEW_EVAL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["score", "strengths", "improvements", "recommendedTopics"],
  properties: {
    score: { type: "number", minimum: 0, maximum: 10 },
    strengths: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
    recommendedTopics: { type: "array", items: { type: "string" } },
  },
};

const RESUME_PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["skills", "predictedRoles", "experienceSummary"],
  properties: {
    skills: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["skill", "evidence"],
        properties: {
          skill: { type: "string" },
          evidence: { type: "string" },
        },
      },
    },
    predictedRoles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["role", "fitLevel", "reason", "evidence"],
        properties: {
          role: { type: "string" },
          fitLevel: { type: "string", enum: ["Strong", "Moderate", "Stretch"] },
          reason: { type: "string" },
          evidence: { type: "string" },
        },
      },
    },
    experienceSummary: { type: "string" },
  },
};

const RESUME_ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "requiredSkills",
    "matchedSkills",
    "missingSkills",
    "predictedRoles",
    "summary",
    "roadmap",
  ],
  properties: {
    requiredSkills: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["skill", "importance", "source"],
        properties: {
          skill: { type: "string" },
          importance: { type: "string", enum: ["High", "Medium", "Low"] },
          source: {
            type: "string",
            enum: ["job_description", "target_role"],
          },
        },
      },
    },
    matchedSkills: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["requiredSkill", "resumeEvidence"],
        properties: {
          requiredSkill: { type: "string" },
          resumeEvidence: { type: "string" },
        },
      },
    },
    missingSkills: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["skill", "severity", "reason", "source"],
        properties: {
          skill: { type: "string" },
          severity: { type: "string", enum: ["High", "Medium", "Low"] },
          reason: { type: "string" },
          source: {
            type: "string",
            enum: ["job_description", "target_role"],
          },
        },
      },
    },
    predictedRoles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["role", "fitLevel", "reason", "evidence"],
        properties: {
          role: { type: "string" },
          fitLevel: { type: "string", enum: ["Strong", "Moderate", "Stretch"] },
          reason: { type: "string" },
          evidence: { type: "string" },
        },
      },
    },
    summary: { type: "string" },
    roadmap: {
      type: "object",
      additionalProperties: false,
      required: ["month1", "month2", "month3"],
      properties: {
        month1: { type: "array", items: { type: "string" } },
        month2: { type: "array", items: { type: "string" } },
        month3: { type: "array", items: { type: "string" } },
      },
    },
  },
};

const ROLE_SKILLS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["skills"],
  properties: {
    skills: {
      type: "array",
      items: { type: "string" },
    },
  },
};

module.exports = {
  GAP_ENRICHMENT_SCHEMA,
  INTERVIEW_EVAL_SCHEMA,
  RESUME_PROFILE_SCHEMA,
  RESUME_ANALYSIS_SCHEMA,
  ROLE_SKILLS_SCHEMA,
};
