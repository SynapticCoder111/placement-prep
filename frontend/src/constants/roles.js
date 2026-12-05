export const CUSTOM_ROLE_OPTION = "__custom__";
export const CUSTOM_ROLE_LABEL = "Other (type your custom role)";
export const NO_ROLE_LABEL = "Select a target role";

export const ROLE_GROUPS = [
  {
    label: "Software Development",
    roles: [
      "Software Engineer",
      "Frontend Developer",
      "Backend Developer",
      "Full Stack Developer",
      "Mobile App Developer",
      "QA / Software Test Engineer",
    ],
  },
  {
    label: "Data & AI",
    roles: [
      "Data Analyst",
      "Data Scientist",
      "Data Engineer",
      "Machine Learning Engineer",
    ],
  },
  {
    label: "Cloud & Infrastructure",
    roles: ["DevOps Engineer", "Cloud Engineer"],
  },
  {
    label: "Design & Business",
    roles: ["UI/UX Designer", "Business Analyst", "Marketing", "HR"],
  },
];

export const ROLE_OPTIONS = ROLE_GROUPS.flatMap((group) => group.roles);

const ROLE_BY_LOWERCASE = new Map(
  ROLE_OPTIONS.map((role) => [role.toLowerCase(), role])
);

export function findPresetRole(rawRole) {
  const role = typeof rawRole === "string" ? rawRole.trim() : "";
  if (!role) return "";
  return ROLE_BY_LOWERCASE.get(role.toLowerCase()) || "";
}

export function toRoleInputState(rawRole) {
  const role = typeof rawRole === "string" ? rawRole.trim() : "";

  if (!role || /^other(\s*\(.*\))?$/i.test(role)) {
    return { selection: "", customRole: "" };
  }

  const presetRole = findPresetRole(role);

  if (presetRole) {
    return { selection: presetRole, customRole: "" };
  }

  // Roles saved before this preset list existed (for example Teacher, Lawyer,
  // or Civil Engineer) stay usable through the custom-role field.
  return { selection: CUSTOM_ROLE_OPTION, customRole: role };
}

export function readStoredTargetRole() {
  try {
    const stored = JSON.parse(localStorage.getItem("user"));
    return typeof stored?.targetRole === "string" ? stored.targetRole.trim() : "";
  } catch {
    return "";
  }
}
