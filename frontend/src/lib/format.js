/** Clamps any score-like value into an integer between 0 and 100. */
export function clampScore(value) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}
