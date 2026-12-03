/**
 * Skill dictionary, role profiles, aliases, and fallback priority metadata.
 */

const SKILLS = [
  // Frontend
  { name: "HTML", aliases: ["html", "html5"] },
  { name: "CSS", aliases: ["css", "css3"] },
  { name: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript"] },
  { name: "TypeScript", aliases: ["typescript", "ts"] },
  { name: "React", aliases: ["react", "react.js", "reactjs"] },
  { name: "Next.js", aliases: ["next.js", "nextjs", "next js"] },
  { name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { name: "Redux", aliases: ["redux"] },

  // Backend
  { name: "Node.js", aliases: ["node", "node.js", "nodejs"] },
  { name: "Express", aliases: ["express", "express.js", "expressjs"] },
  { name: "REST API", aliases: ["rest api", "rest apis", "restful", "restful api"] },
  { name: "GraphQL", aliases: ["graphql"] },
  { name: "Python", aliases: ["python"] },
  { name: "Java", aliases: ["java"] },
  { name: "C++", aliases: ["c++"] },
  { name: "C#", aliases: ["c#"] },

  // Databases
  { name: "MongoDB", aliases: ["mongodb", "mongo"] },
  { name: "Mongoose", aliases: ["mongoose"] },
  { name: "SQL", aliases: ["sql"] },
  { name: "MySQL", aliases: ["mysql"] },
  { name: "PostgreSQL", aliases: ["postgresql", "postgres"] },

  // Data analytics
  { name: "Excel", aliases: ["excel", "ms excel", "microsoft excel"] },
  { name: "Power BI", aliases: ["power bi", "powerbi", "power-bi"] },
  { name: "Statistics", aliases: ["statistics", "statistical", "statistical analysis", "stats"] },

  // Computer science fundamentals
  { name: "DSA", aliases: ["dsa", "data structures", "data structure", "data structures and algorithms", "algorithms"] },
  { name: "OOP", aliases: ["oop", "object oriented programming", "object-oriented programming"] },
  { name: "DBMS", aliases: ["dbms", "database management system", "database management systems"] },
  { name: "Operating Systems", aliases: ["operating system", "operating systems", "os"] },
  { name: "System Design", aliases: ["system design", "system designing", "software design"] },

  // Tooling / cloud
  { name: "Git", aliases: ["git"] },
  { name: "GitHub", aliases: ["github"] },
  { name: "Docker", aliases: ["docker"] },
  { name: "AWS", aliases: ["aws", "amazon web services"] },
  { name: "Linux", aliases: ["linux", "unix"] },
];

/**
 * Required skills per target role. These are canonical names from SKILLS.
 */
const ROLE_SKILLS = {
  "Frontend Developer": ["HTML", "CSS", "JavaScript", "React", "Git"],
  "Backend Developer": ["Node.js", "Express", "MongoDB", "REST API", "Git"],
  "Full Stack Developer": ["React", "Node.js", "MongoDB", "JavaScript", "Git"],
  "Software Engineer": ["DSA", "JavaScript", "React", "Node.js", "DBMS", "Git"],
  "Data Analyst": ["SQL", "Python", "Excel", "Power BI", "Statistics"],
};

/**
 * Generic job titles map to the Full Stack profile.
 */
const DEFAULT_ROLE_SKILLS = ROLE_SKILLS["Full Stack Developer"];

/**
 * Accepted spellings for each target role.
 */
const ROLE_ALIASES = new Map([
  ["frontend", "Frontend Developer"],
  ["front end", "Frontend Developer"],
  ["frontend developer", "Frontend Developer"],
  ["front-end developer", "Frontend Developer"],
  ["backend", "Backend Developer"],
  ["back end", "Backend Developer"],
  ["backend developer", "Backend Developer"],
  ["back-end developer", "Backend Developer"],
  ["full stack", "Full Stack Developer"],
  ["full-stack", "Full Stack Developer"],
  ["fullstack", "Full Stack Developer"],
  ["full stack developer", "Full Stack Developer"],
  ["full-stack developer", "Full Stack Developer"],
  ["software engineer", "Software Engineer"],
  ["software developer", "Software Engineer"],
  ["software engineering", "Software Engineer"],
  ["software engineer i", "Software Engineer"],
  ["sde", "Software Engineer"],
  ["sde 1", "Software Engineer"],
  ["sde-1", "Software Engineer"],
  ["data analyst", "Data Analyst"],
  ["data analysis", "Data Analyst"],
  ["data analytics", "Data Analyst"],
]);

/**
 * Priority metadata used when the LLM is unavailable or returns a partial
 * response. Reasons are intentionally short enough to fit in a UI badge.
 */
const SKILL_INSIGHTS = {
  HTML: {
    severity: "High",
    reason: "Fundamental for frontend roles and needed to build accessible interfaces.",
  },
  CSS: {
    severity: "High",
    reason: "Essential for responsive layouts, styling, and frontend interviews.",
  },
  JavaScript: {
    severity: "High",
    reason: "Core language for frontend and full-stack interviews; expect live coding.",
  },
  TypeScript: {
    severity: "Medium",
    reason: "Common in modern teams and often expected alongside React or Node.js.",
  },
  React: {
    severity: "High",
    reason: "Core frontend library; expect components, hooks, and state questions.",
  },
  "Next.js": {
    severity: "Medium",
    reason: "Common in production React teams; practice routing and data fetching.",
  },
  "Tailwind CSS": {
    severity: "Low",
    reason: "Useful for fast UI work; learn it alongside a React project.",
  },
  Redux: {
    severity: "Medium",
    reason: "Frequently requested for larger React applications and state questions.",
  },
  "Node.js": {
    severity: "High",
    reason: "Core backend runtime; used for APIs and full-stack project interviews.",
  },
  Express: {
    severity: "High",
    reason: "Common Node.js framework; expect routing, middleware, and REST questions.",
  },
  "REST API": {
    severity: "High",
    reason: "API design is a standard backend and full-stack interview topic.",
  },
  GraphQL: {
    severity: "Low",
    reason: "A useful differentiator; learn it after REST fundamentals.",
  },
  Python: {
    severity: "High",
    reason: "Core language for data and backend roles; expect coding and data tasks.",
  },
  Java: {
    severity: "High",
    reason: "Core language for many backend and software engineering roles.",
  },
  "C++": {
    severity: "Medium",
    reason: "Common in DSA-heavy interviews and systems-oriented roles.",
  },
  "C#": {
    severity: "Medium",
    reason: "Common in enterprise backend roles; practice OOP and async code.",
  },
  MongoDB: {
    severity: "Medium",
    reason: "Frequently used with Node.js; practice schemas, queries, and indexing.",
  },
  Mongoose: {
    severity: "Medium",
    reason: "Expected with MongoDB projects; know schemas, validation, and population.",
  },
  SQL: {
    severity: "High",
    reason: "Core data skill for analyst and backend interviews; expect joins and aggregations.",
  },
  MySQL: {
    severity: "Medium",
    reason: "Common relational database; practice joins, indexes, and transactions.",
  },
  PostgreSQL: {
    severity: "Medium",
    reason: "Common relational database; practice joins, indexes, and transactions.",
  },
  Excel: {
    severity: "Medium",
    reason: "Common analyst tool; practice pivot tables, lookups, and dashboards.",
  },
  "Power BI": {
    severity: "Medium",
    reason: "Expected for many analyst roles; build at least one dashboard project.",
  },
  Statistics: {
    severity: "High",
    reason: "Needed for hypothesis testing, experiment analysis, and analyst interviews.",
  },
  DSA: {
    severity: "High",
    reason: "Needed for coding interviews, problem-solving rounds, and most software screens.",
  },
  OOP: {
    severity: "High",
    reason: "Common interview topic; practice classes, inheritance, and SOLID principles.",
  },
  DBMS: {
    severity: "High",
    reason: "Frequently assessed in CS fundamentals interviews; learn normalization and indexing.",
  },
  "Operating Systems": {
    severity: "Medium",
    reason: "Common in CS fundamentals rounds; focus on processes, memory, and deadlocks.",
  },
  "System Design": {
    severity: "High",
    reason: "Expected in software engineering interviews; practice scalable component design.",
  },
  Git: {
    severity: "Medium",
    reason: "Expected in team workflows; explain branching, merging, and pull requests.",
  },
  GitHub: {
    severity: "Low",
    reason: "Useful for showing projects and collaborating; strengthen your profile and PR workflow.",
  },
  Docker: {
    severity: "Low",
    reason: "Valuable for deployment-focused roles; add it after core language skills.",
  },
  AWS: {
    severity: "Low",
    reason: "A differentiator for cloud roles; learn it after core development skills.",
  },
  Linux: {
    severity: "Low",
    reason: "Useful for backend and DevOps work; practice common commands and permissions.",
  },
};

const SEVERITY_RANK = { High: 0, Medium: 1, Low: 2 };

module.exports = {
  SKILLS,
  ROLE_SKILLS,
  DEFAULT_ROLE_SKILLS,
  ROLE_ALIASES,
  SKILL_INSIGHTS,
  SEVERITY_RANK,
};
