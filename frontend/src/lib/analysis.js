export const SEVERITY_RANK = { High: 0, Medium: 1, Low: 2 };

export function normalizeSeverity(value) {
  const severity = String(value || "").toLowerCase();
  if (severity === "high" || severity === "critical") return "High";
  if (severity === "low") return "Low";
  return "Medium";
}

export function normalizeSkillNames(value) {
  if (!Array.isArray(value)) return [];

  const seen = new Set();
  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && typeof item.skill === "string") {
        return item.skill.trim();
      }
      return "";
    })
    .filter((skill) => {
      if (!skill) return false;
      const key = skill.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function normalizeMissingSkills(value) {
  if (!Array.isArray(value)) return [];

  const seen = new Set();

  return value
    .map((item) => {
      if (typeof item === "string") {
        return { skill: item.trim(), severity: "Medium", reason: "" };
      }
      if (item && typeof item === "object") {
        return {
          skill: String(item.skill || item.name || "").trim(),
          severity: normalizeSeverity(item.severity),
          reason: typeof item.reason === "string" ? item.reason.trim() : "",
        };
      }
      return null;
    })
    .filter((item) => {
      if (!item?.skill) return false;
      const key = item.skill.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort(
      (a, b) => (SEVERITY_RANK[a.severity] ?? 1) - (SEVERITY_RANK[b.severity] ?? 1)
    );
}

export function getMissingSkillDetails(result) {
  const detailed = Array.isArray(result?.missingSkillDetails)
    ? result.missingSkillDetails
    : Array.isArray(result?.missingSkills)
      ? result.missingSkills
      : [];
  const names = Array.isArray(result?.missing) ? result.missing : [];

  return normalizeMissingSkills(
    detailed.length > 0 ? detailed : names.length > 0 ? names : []
  );
}

export function getMatchedSkills(result) {
  return normalizeSkillNames(result?.matched ?? result?.matchedSkills ?? []);
}

export function getRequiredSkills(result) {
  return normalizeSkillNames(
    result?.requiredSkills ??
      result?.extractedJdSkills ??
      result?.jobSkills ??
      []
  );
}

export function getPredictedRoles(result) {
  return Array.isArray(result?.predictedRoles) ? result.predictedRoles : [];
}

export function getMatchPercentage(result) {
  return Math.min(
    100,
    Math.max(0, Math.round(Number(result?.matchPercentage) || 0))
  );
}

export function getReadinessScore(result) {
  return Math.min(
    100,
    Math.max(
      0,
      Math.round(Number(result?.readinessScore ?? result?.matchPercentage) || 0)
    )
  );
}

export function getEvidenceMap(result) {
  const matchedDetails = Array.isArray(result?.matchedDetails)
    ? result.matchedDetails
    : [];

  return {
    matchedDetails,
    evidenceBySkill: new Map(
      matchedDetails
        .filter((item) => item?.skill && item?.evidence)
        .map((item) => [String(item.skill).toLowerCase(), item.evidence])
    ),
  };
}
