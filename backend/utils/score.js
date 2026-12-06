const { INTERVIEW_SCORE_MAX } = require("../constants/score");

/**
 * Converts a score from an explicitly known source scale into the public
 * 0-100 interview score contract.
 *
 * @param {unknown} value
 * @param {number} sourceMax The maximum of the source scale. Defaults to 100.
 * @returns {number} An integer from 0 to 100.
 */
function normalizeScore(value, sourceMax = INTERVIEW_SCORE_MAX) {
  const numeric = Number(value);
  const max = Number(sourceMax);

  if (!Number.isFinite(numeric) || !Number.isFinite(max) || max <= 0) {
    return 0;
  }

  const clamped = Math.min(max, Math.max(0, numeric));
  return Math.round((clamped / max) * INTERVIEW_SCORE_MAX);
}

module.exports = {
  normalizeScore,
};
