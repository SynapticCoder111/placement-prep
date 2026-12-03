const { callLlmJson, getLlmConfig } = require("../llm/groqClient");
const {
  FALLBACK_ROLE_SKILLS,
  KEYWORD_FALLBACKS,
  GENERIC_ROLE_SKILLS,
} = require("../constants/roleFallbacks");
const { ROLE_SKILLS_SCHEMA } = require("../constants/aiSchemas");
const {
  normalizeTargetRole,
  resolveTargetRole,
  getRoleSkills,
  canonicalizeSkillName,
} = require("../utils/skillExtractor");

const MAX_SKILLS = 10;
const MIN_VALID_SKILLS = 3;

function normalizeSkillList(raw) {
  const source = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray(raw.skills)
      ? raw.skills
      : [];

  const seen = new Set();
  const skills = [];

  for (const item of source) {
    if (typeof item !== "string") continue;

    const cleaned = item
      .replace(/^[\s\-*.\d)]+/, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned || cleaned.length > 60 || cleaned.split(" ").length > 8) {
      continue;
    }

    const skill = canonicalizeSkillName(cleaned).slice(0, 60);
    const key = skill.toLowerCase();

    if (!skill || seen.has(key)) continue;

    seen.add(key);
    skills.push(skill);

    if (skills.length >= MAX_SKILLS) break;
  }

  return skills;
}

function fallbackSkillsForRole(role) {
  const exactKey = Object.keys(FALLBACK_ROLE_SKILLS).find(
    (key) => key.toLowerCase() === role.toLowerCase()
  );

  if (exactKey) return [...FALLBACK_ROLE_SKILLS[exactKey]];

  const keywordMatch = KEYWORD_FALLBACKS.find(({ pattern }) =>
    pattern.test(role)
  );

  return keywordMatch ? [...keywordMatch.skills] : [...GENERIC_ROLE_SKILLS];
}

function parseSkillResponse(content) {
  if (typeof content !== "string") return [];

  try {
    return normalizeSkillList(JSON.parse(content));
  } catch {
    // The model sometimes wraps the array in prose or a markdown fence.
  }

  const start = content.indexOf("[");
  const end = content.lastIndexOf("]");

  if (start === -1 || end <= start) return [];

  try {
    return normalizeSkillList(JSON.parse(content.slice(start, end + 1)));
  } catch {
    return [];
  }
}

/**
 * Generates the top skills for a custom role.
 *
 * The prompt is intentionally fixed so the model returns a predictable JSON
 * array. If no API key is available, or the response is unusable, the curated
 * fallback profile keeps the gap analysis and roadmap working.
 *
 * @param {string} rawRole
 * @returns {Promise<{role: string, skills: string[], source: "predefined"|"ai"|"fallback"|"none", model: string|null}>}
 */
async function generateRoleSkillsWithAI(rawRole) {
  const role = resolveTargetRole(rawRole);
  const canonical = normalizeTargetRole(role);

  if (canonical) {
    return {
      role: canonical,
      skills: [...getRoleSkills(canonical)],
      source: "predefined",
      model: null,
    };
  }

  if (!role) {
    return { role: "", skills: [], source: "none", model: null };
  }

  const fallback = {
    role,
    skills: fallbackSkillsForRole(role),
    source: "fallback",
    model: null,
  };

  const llmConfig = getLlmConfig();

  if (!llmConfig.apiKey) return fallback;

  const prompt = `List the top 10 technical and soft skills required for a ${role}. Return ONLY valid JSON matching the schema { "skills": string[] }.`;

  try {
    const llmRes = await callLlmJson({
      schemaName: "role_skills",
      schema: ROLE_SKILLS_SCHEMA,
      maxTokens: 500,
      temperature: 0,
      reasoningEffort: "low",
      messages: [
        {
          role: "system",
          content:
            "You are a career skills taxonomy assistant. Return strictly JSON with a skills array of up to 10 concise skills.",
        },
        { role: "user", content: prompt },
      ],
    });

    if (!llmRes.ok) {
      console.error("generateRoleSkillsWithAI error:", llmRes.error);
      return fallback;
    }

    const skills = normalizeSkillList(llmRes.data);

    if (skills.length < MIN_VALID_SKILLS) {
      console.error(
        `LLM returned only ${skills.length} usable skills for custom role "${role}".`
      );
      return fallback;
    }

    return { role, skills, source: "ai", model: llmRes.model };
  } catch (err) {
    console.error("generateRoleSkillsWithAI error:", err.message);
    return fallback;
  }
}

/**
 * Resolves required skills for a role, reusing skills already saved on the
 * user when the role has not changed. Fallback results are refreshed once an
 * API key becomes available.
 */
async function resolveRoleSkills({ role, user = null } = {}) {
  const resolvedRole = resolveTargetRole(role);
  const canonical = normalizeTargetRole(resolvedRole);

  if (canonical) {
    return {
      role: canonical,
      skills: [...getRoleSkills(canonical)],
      source: "predefined",
      model: null,
    };
  }

  if (!resolvedRole) {
    return { role: "", skills: [], source: "none", model: null };
  }

  const storedRole = resolveTargetRole(user?.targetRole);
  const storedSkills = normalizeSkillList(user?.targetRoleSkills);
  const storedSource =
    typeof user?.targetRoleSkillsSource === "string"
      ? user.targetRoleSkillsSource
      : "";
  const sameRole =
    storedRole && storedRole.toLowerCase() === resolvedRole.toLowerCase();
  const refreshFallback =
    storedSource === "fallback" && Boolean(getLlmConfig().apiKey);

  if (sameRole && storedSkills.length > 0 && !refreshFallback) {
    return {
      role: resolvedRole,
      skills: storedSkills,
      source: storedSource || "stored",
      model: null,
    };
  }

  return generateRoleSkillsWithAI(resolvedRole);
}

module.exports = {
  FALLBACK_ROLE_SKILLS,
  GENERIC_ROLE_SKILLS,
  normalizeSkillList,
  fallbackSkillsForRole,
  parseSkillResponse,
  generateRoleSkillsWithAI,
  resolveRoleSkills,
};
