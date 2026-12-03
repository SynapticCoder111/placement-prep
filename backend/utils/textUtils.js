/** Cleans extracted PDF text (null bytes, repeated whitespace). */
function cleanText(raw) {
  return String(raw || "")
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Normalizes missing-skill input into unique `{ skill, severity?, reason? }`. */
function normalizeMissingInput(value) {
  if (!Array.isArray(value)) return [];

  const seen = new Set();
  const details = [];

  for (const item of value) {
    const skill =
      typeof item === "string"
        ? item.trim()
        : item && typeof item === "object" && typeof item.skill === "string"
          ? item.skill.trim()
          : "";

    if (!skill || seen.has(skill.toLowerCase())) continue;
    seen.add(skill.toLowerCase());

    details.push(
      item && typeof item === "object"
        ? {
            skill,
            severity: item.severity,
            reason: item.reason,
          }
        : { skill }
    );
  }

  return details;
}

module.exports = { cleanText, normalizeMissingInput };
