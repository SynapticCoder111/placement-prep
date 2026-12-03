/**
 * Personalized preparation roadmaps.
 *
 * Each missing skill maps to a short, ordered list of actions a student can
 * check off. Unknown skills get a generic three-step plan so the API always
 * returns something useful.
 *
 * Two shapes are exported:
 * - generateRoadmap(missingSkills): legacy skill-by-skill checklist
 * - generateMonthlyRoadmap(missingSkills, role): month1/month2/month3 plan
 *   used by the timeline UI and the detailed gap response.
 */

const {
  SKILL_ROADMAPS,
  MONTH_KEYS,
  FOUNDATION_SKILLS,
  BUILD_SKILLS,
  INTERVIEW_SKILLS,
} = require("../constants/roadmapTemplates");

function findRoadmapSteps(skill) {
  if (SKILL_ROADMAPS[skill]) return SKILL_ROADMAPS[skill];

  const caseInsensitiveKey = Object.keys(SKILL_ROADMAPS).find(
    (key) => key.toLowerCase() === skill.toLowerCase()
  );

  return caseInsensitiveKey ? SKILL_ROADMAPS[caseInsensitiveKey] : null;
}

function fallbackSteps(skill) {
  return [
    `Learn the fundamentals of ${skill}`,
    `Complete a hands-on ${skill} tutorial`,
    `Build a small project using ${skill}`,
  ];
}

function normalizeMissingSkills(missingSkills = []) {
  if (!Array.isArray(missingSkills)) return [];

  const seen = new Set();

  return missingSkills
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

function formatList(items) {
  if (items.length <= 1) return items[0] || "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function addUnique(target, value) {
  if (value && !target.some((item) => item.toLowerCase() === value.toLowerCase())) {
    target.push(value);
  }
}

function monthIndexForSkill(skill) {
  if (FOUNDATION_SKILLS.has(skill)) return 0;
  if (BUILD_SKILLS.has(skill)) return 1;
  if (INTERVIEW_SKILLS.has(skill)) return 2;
  return 1;
}

function actionForSkill(skill) {
  const steps = findRoadmapSteps(skill) || fallbackSteps(skill);
  return `${skill}: ${steps[0]}`;
}

/**
 * Builds the month-by-month plan used by the new timeline UI.
 *
 * Month 1 focuses on language/foundation skills, month 2 on frameworks,
 * APIs and databases, and month 3 on interview fundamentals plus a
 * portfolio project and mock interviews.
 *
 * @param {Array<string|{skill: string}>} missingSkills
 * @param {string} role
 * @returns {{month1: string[], month2: string[], month3: string[]}}
 */
function generateMonthlyRoadmap(missingSkills = [], role = "") {
  const skills = normalizeMissingSkills(missingSkills);

  if (skills.length === 0) {
    return { month1: [], month2: [], month3: [] };
  }

  const buckets = [[], [], []];

  for (const skill of skills) {
    const monthIndex = monthIndexForSkill(skill);
    addUnique(buckets[monthIndex], actionForSkill(skill));
  }

  if (buckets[0].length === 0) {
    buckets[0].push(
      `Refresh the fundamentals required for ${role || "your target role"}`
    );
  }

  if (buckets[1].length === 0) {
    buckets[1].push(
      `Build a small ${role || "role-specific"} feature and review the concepts you used`
    );
  }

  const projectSkills = skills.slice(0, 3);
  const projectAction = projectSkills.length
    ? `Build a portfolio project using ${formatList(projectSkills)}`
    : "Build one portfolio-ready project";

  const month3Core = buckets[2].slice(0, 4);
  const month3 = [...month3Core];

  addUnique(month3, projectAction);
  addUnique(month3, "Complete 2 mock interviews and review the feedback");

  return {
    month1: buckets[0].slice(0, 5),
    month2: buckets[1].slice(0, 5),
    month3: month3.slice(0, 6),
  };
}

/**
 * Builds a grouped, checklist-ready roadmap from a list of missing skills.
 *
 * @param {string[]} missingSkills Canonical skill names from the gap analysis.
 * @returns {Array<{ skill: string, steps: string[] }>}
 */
function generateRoadmap(missingSkills = []) {
  const skills = normalizeMissingSkills(missingSkills);

  return skills.map((skill) => {
    const steps = findRoadmapSteps(skill) || fallbackSteps(skill);
    return { skill, steps: [...steps] };
  });
}

module.exports = {
  SKILL_ROADMAPS,
  MONTH_KEYS,
  generateRoadmap,
  generateMonthlyRoadmap,
};
