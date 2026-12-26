const crypto = require("crypto");

function normalizePart(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Builds a stable identifier for one resume-analysis input combination.
 *
 * The same resume text, target role, and job description produce the same ID,
 * so a generated roadmap can be found again without another generation call.
 * Changing any of those inputs produces a different ID and therefore a
 * different roadmap association.
 */
function buildAnalysisId({
  resumeText = "",
  resumeSkills = [],
  targetRole = "",
  jobDescription = "",
} = {}) {
  const text = normalizePart(resumeText);
  const skills = text
    ? []
    : (Array.isArray(resumeSkills) ? resumeSkills : [])
        .map(normalizePart)
        .filter(Boolean)
        .sort();

  const payload = JSON.stringify({
    resumeText: text,
    resumeSkills: skills,
    targetRole: normalizePart(targetRole),
    jobDescription: normalizePart(jobDescription),
  });

  return `analysis_${crypto
    .createHash("sha256")
    .update(payload)
    .digest("hex")
    .slice(0, 24)}`;
}

module.exports = { buildAnalysisId };
