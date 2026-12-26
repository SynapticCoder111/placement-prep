import { INTERVIEW_SCORE_MAX } from "../constants/score";

/**
 * Clamps a score-like value into an integer on the public interview score
 * contract. This never multiplies or converts a score.
 */
export function clampScore(value, max = INTERVIEW_SCORE_MAX) {
  const safeMax = Number(max) > 0 ? Number(max) : INTERVIEW_SCORE_MAX;
  return Math.min(safeMax, Math.max(0, Math.round(Number(value) || 0)));
}

/**
 * Distinguishes a real score, including 0, from a missing value. Numeric
 * strings are accepted because older saved analyses may store numbers as
 * strings.
 */
export function hasNumericScore(value) {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") {
    return value.trim() !== "" && Number.isFinite(Number(value));
  }
  return false;
}
