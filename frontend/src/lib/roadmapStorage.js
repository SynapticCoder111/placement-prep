import { normalizeMissingSkills } from "./analysis";

const PLANS_KEY = "roadmapPlans";
const LEGACY_ANALYSIS_KEY = "legacy";
const PROGRESS_PREFIX = "roadmapProgress";
const MONTH_KEYS = ["month1", "month2", "month3"];

function normalizeRoadmap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

  return MONTH_KEYS.reduce((result, key) => {
    const items = Array.isArray(raw[key]) ? raw[key] : [];
    result[key] = items
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim());
    return result;
  }, {});
}

function hasRoadmapShape(raw) {
  return Boolean(normalizeRoadmap(raw));
}

export function readRoadmapPlans() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PLANS_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

export function getAnalysisStorageKey(analysis) {
  const analysisId =
    typeof analysis?.analysisId === "string" ? analysis.analysisId.trim() : "";
  return analysisId || LEGACY_ANALYSIS_KEY;
}

export function getRoadmapProgressKey(plan) {
  if (plan?.legacy) return PROGRESS_PREFIX;

  const analysisId =
    typeof plan?.analysisId === "string" ? plan.analysisId.trim() : "";
  return analysisId
    ? `${PROGRESS_PREFIX}:${analysisId}`
    : PROGRESS_PREFIX;
}

/**
 * Returns the plan associated with this analysis, if one exists.
 *
 * Older saved analyses embedded the roadmap directly in `lastAnalysis`.
 * Those plans are still readable and keep using the original, unnamespaced
 * progress key.
 */
export function readRoadmapPlan(analysis) {
  if (!analysis || typeof analysis !== "object") return null;

  const key = getAnalysisStorageKey(analysis);
  const stored = readRoadmapPlans()[key];

  if (stored && hasRoadmapShape(stored.roadmap)) {
    return {
      ...stored,
      analysisId:
        typeof stored.analysisId === "string" && stored.analysisId.trim()
          ? stored.analysisId
          : key === LEGACY_ANALYSIS_KEY
            ? null
            : key,
      roadmap: normalizeRoadmap(stored.roadmap),
      missingSkills: normalizeMissingSkills(stored.missingSkills),
    };
  }

  if (hasRoadmapShape(analysis.roadmap)) {
    return {
      analysisId:
        typeof analysis.analysisId === "string" && analysis.analysisId.trim()
          ? analysis.analysisId
          : null,
      legacy: true,
      targetRole: analysis.targetRole || "",
      roadmap: normalizeRoadmap(analysis.roadmap),
      missingSkills: normalizeMissingSkills(
        analysis.missingSkillDetails ??
          analysis.missingSkills ??
          analysis.missing ??
          []
      ),
      source: analysis.source || "legacy",
      analysis: analysis.analysis || null,
    };
  }

  return null;
}

export function saveRoadmapPlan(plan) {
  if (!plan || !hasRoadmapShape(plan.roadmap)) return null;

  const key = getAnalysisStorageKey(plan);
  const nextPlan = {
    ...plan,
    analysisId:
      typeof plan.analysisId === "string" && plan.analysisId.trim()
        ? plan.analysisId
        : null,
    roadmap: normalizeRoadmap(plan.roadmap),
    missingSkills: normalizeMissingSkills(plan.missingSkills),
  };

  try {
    const plans = readRoadmapPlans();
    plans[key] = nextPlan;
    localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
    return nextPlan;
  } catch {
    return null;
  }
}

export function clearStoredRoadmapData() {
  try {
    localStorage.removeItem(PLANS_KEY);

    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key && key.startsWith(PROGRESS_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Roadmap persistence is optional.
  }
}
