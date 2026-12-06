import { INTERVIEW_SCORE_MAX } from "../constants/score";

/**
 * Clamps a score-like value into an integer on the public interview score
 * contract. This never multiplies or converts a score.
 */
export function clampScore(value, max = INTERVIEW_SCORE_MAX) {
  const safeMax = Number(max) > 0 ? Number(max) : INTERVIEW_SCORE_MAX;
  return Math.min(safeMax, Math.max(0, Math.round(Number(value) || 0)));
}
