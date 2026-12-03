import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import axios from "axios";
import { API_BASE_URL, getErrorMessage } from "../api";
import { Skeleton } from "./ui";

const SEVERITY_RANK = { High: 0, Medium: 1, Low: 2 };
const CUSTOM_ROLE_OPTION = "__custom__";
const DEFAULT_TARGET_ROLE = "Frontend Developer";
const ROLE_OPTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "UI/UX Designer",
  "Marketing",
  "HR",
  "Teacher",
  "Lawyer",
  "Civil Engineer",
];

function readStoredRole() {
  try {
    const stored = JSON.parse(localStorage.getItem("user"));
    return typeof stored?.targetRole === "string"
      ? stored.targetRole.trim()
      : "";
  } catch {
    return "";
  }
}

function toRoleInputState(rawRole) {
  const role = typeof rawRole === "string" ? rawRole.trim() : "";
  if (!role || /^other(\s*\(.*\))?$/i.test(role)) {
    return { selection: DEFAULT_TARGET_ROLE, customRole: "" };
  }
  if (ROLE_OPTIONS.includes(role)) {
    return { selection: role, customRole: "" };
  }
  return { selection: CUSTOM_ROLE_OPTION, customRole: role };
}

function normalizeSeverity(value) {
  const severity = String(value || "").toLowerCase();
  if (severity === "high" || severity === "critical") return "High";
  if (severity === "low") return "Low";
  return "Medium";
}

function normalizeSkillNames(value) {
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

function normalizeMissingSkills(result) {
  const detailed = Array.isArray(result?.missingSkillDetails)
    ? result.missingSkillDetails
    : Array.isArray(result?.missingSkills)
      ? result.missingSkills
      : [];
  const names = Array.isArray(result?.missing) ? result.missing : [];

  const raw =
    detailed.length > 0
      ? detailed
      : names.length > 0
        ? names
        : Array.isArray(result?.missingSkills)
          ? result.missingSkills
          : [];

  const seen = new Set();

  return raw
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

export default function SkillGap({
  targetRole: userTargetRole = "",
  result = null,
  onAnalyzed,
}) {
  const syncedRole = (userTargetRole || "").trim();
  const fallbackRole =
    syncedRole || (result?.targetRole || "").trim() || readStoredRole();
  const derivedRole = toRoleInputState(fallbackRole);
  const [editedRole, setEditedRole] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasMatchingEdit =
    editedRole !== null && editedRole.forPropRole === syncedRole;
  const roleSelection = hasMatchingEdit
    ? editedRole.selection
    : derivedRole.selection;
  const customRole = hasMatchingEdit
    ? editedRole.customRole
    : derivedRole.customRole;

  const activeTargetRole =
    roleSelection === CUSTOM_ROLE_OPTION ? customRole.trim() : roleSelection;

  async function handleAnalyze(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      onAnalyzed?.(null);
      setError("You are not logged in. Please log in again.");
      return;
    }

    if (!activeTargetRole && !jobDescription.trim()) {
      setError("Enter a target role or paste a job description.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/resume/analyze`,
        {
          targetRole: activeTargetRole,
          jobDescription: jobDescription.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const nextResult = data?.data || null;
      onAnalyzed?.(nextResult);
    } catch (err) {
      onAnalyzed?.(null);
      setError(
        err?.response?.status === 401
          ? "Your session has expired. Please log in again."
          : getErrorMessage(err, "Could not analyse the skill gap.")
      );
    } finally {
      setLoading(false);
    }
  }

  const matched = normalizeSkillNames(
    result?.matched ?? result?.matchedSkills ?? []
  );
  const matchedDetails = Array.isArray(result?.matchedDetails)
    ? result.matchedDetails
    : [];
  const evidenceBySkill = new Map(
    matchedDetails
      .filter((item) => item?.skill && item?.evidence)
      .map((item) => [String(item.skill).toLowerCase(), item.evidence])
  );
  const required = normalizeSkillNames(
    result?.requiredSkills ??
      result?.extractedJdSkills ??
      result?.jobSkills ??
      []
  );
  const missingSkills = normalizeMissingSkills(result);
  const highPriority = missingSkills.filter((item) => item.severity === "High");
  const lowPriority = missingSkills.filter((item) => item.severity !== "High");
  const predictedRoles = Array.isArray(result?.predictedRoles)
    ? result.predictedRoles
    : [];
  const matchPercentage = Math.min(
    100,
    Math.max(0, Math.round(Number(result?.matchPercentage) || 0))
  );
  const readinessScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(Number(result?.readinessScore ?? result?.matchPercentage) || 0)
    )
  );
  const analysisSource =
    result?.analysis?.source === "ai" ? "AI analysis" : "Rule-based analysis";
  const scopeLabel =
    result?.usedJobDescription || result?.source === "jobDescription"
      ? "Role + job description"
      : result?.requiredSkillsSource === "ai"
        ? "AI role profile"
        : "Role profile";

  return (
    <section className="panel p-5 sm:p-6">
      <header>
        <p className="caption">Step 2</p>
        <h2 className="h2 mt-1">Skill gap analysis</h2>
        <p className="mt-1 small-text">
          Compare your resume against your target role and an optional job
          description.
        </p>
      </header>

      <form onSubmit={handleAnalyze} className="mt-5">
        <div className="mb-3">
          <label htmlFor="gap-target-role" className="label">
            Target role
          </label>
          <select
            id="gap-target-role"
            value={roleSelection}
            onChange={(event) => {
              const nextRole = event.target.value;
              setEditedRole({
                forPropRole: syncedRole,
                selection: nextRole,
                customRole: nextRole === CUSTOM_ROLE_OPTION ? customRole : "",
              });
            }}
            disabled={loading}
            className="input"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
            <option value={CUSTOM_ROLE_OPTION}>
              Other (type your custom role)
            </option>
          </select>

          {roleSelection === CUSTOM_ROLE_OPTION && (
            <div className="mt-2">
              <input
                id="gap-custom-target-role"
                type="text"
                value={customRole}
                onChange={(event) =>
                  setEditedRole({
                    forPropRole: syncedRole,
                    selection: CUSTOM_ROLE_OPTION,
                    customRole: event.target.value,
                  })
                }
                maxLength={80}
                disabled={loading}
                placeholder="e.g. Clinical Trial Coordinator"
                autoComplete="off"
                className="input"
              />
            </div>
          )}
        </div>

        <label htmlFor="job-description" className="label">
          Job description (optional)
        </label>
        <textarea
          id="job-description"
          rows={5}
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          placeholder="Paste a job description to analyze together with your target role..."
          className="input"
        />
        <p className="mt-1 small-text">
          Optional. When provided, your resume is evaluated against both your
          target role and this job description.
        </p>

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary mt-3 w-full">
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </form>

      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <SkillGapSkeleton />
          </motion.div>
        )}

        {!loading && !result && !error && (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-5 border border-dashed border-app px-4 py-5"
          >
            <p className="small-text">
              Your match score, priority gaps, and summary will appear here.
            </p>
          </motion.div>
        )}

        {!loading && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="panel-2 mt-5 p-4"
          >
            <div>
              <p className="caption">Target role</p>
              <p className="mt-1 body-text font-semibold">
                {result.targetRole || "Custom job description"}
              </p>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 small-text">
              <span>{scopeLabel}</span>
              <span>{analysisSource}</span>
              {result.analysis?.model && <span>{result.analysis.model}</span>}
            </div>

            {result.analysis?.summary && (
              <p className="accent-rule mt-4 body-text">
                {result.analysis.summary}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-[12rem] flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="caption">Match</span>
                  <span className="text-3xl font-semibold">
                    {matchPercentage}%
                  </span>
                </div>
                <div className="progress-track mt-2">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${matchPercentage}%` }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                <p className="mt-1 small-text">
                  {matched.length} of {required.length} skills matched
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="caption">Readiness</p>
                <p className="mt-1 text-3xl font-semibold">
                  {readinessScore}
                  <span className="small-text"> / 100</span>
                </p>
              </div>
            </div>

            <PriorityGroup
              title="High priority"
              subtitle="Close these first — they are core interview and role requirements."
              items={highPriority}
              emptyText="No high-priority gaps."
            />

            <PriorityGroup
              title="Lower priority"
              subtitle="Medium and low severity gaps. Learn these after the core skills."
              items={lowPriority}
              emptyText="No lower-priority gaps."
            />

            <div className="mt-5 border-t border-app pt-4">
              <p className="caption">
                {result.usedJobDescription || result.source === "jobDescription"
                  ? "Role and job description require"
                  : "Role requires"}
              </p>
              {required.length > 0 ? (
                <p className="mt-2 body-text">{required.join(" · ")}</p>
              ) : (
                <p className="mt-2 small-text">No required skills found.</p>
              )}
            </div>

            <SkillList
              title="Matched skills"
              skills={matched}
              evidenceBySkill={evidenceBySkill}
              matchedDetails={matchedDetails}
              emptyText="No required skills matched yet."
            />

            {predictedRoles.length > 0 && (
              <div className="mt-5 border-t border-app pt-4">
                <p className="caption">Predicted role options</p>
                <div className="mt-2">
                  {predictedRoles.map((item, idx) => (
                    <div
                      key={`${item.role}-${idx}`}
                      className="border-b border-app py-2 last:border-b-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{item.role}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                          {item.fitLevel || "Moderate"}
                        </span>
                      </div>
                      {item.reason && (
                        <p className="mt-0.5 text-xs leading-5 text-muted">
                          {item.reason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function PriorityGroup({ title, subtitle, items = [], emptyText }) {
  return (
    <div className="mt-5 border-t border-app pt-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="h3">{title}</h3>
          <p className="mt-1 small-text">{subtitle}</p>
        </div>
        <span className="small-text">{items.length}</span>
      </div>

      {items.length > 0 ? (
        <ul className="list-dash mt-3 space-y-2">
          {items.map((item, index) => (
            <li key={`${item.skill}-${index}`} className="text-sm leading-6">
              <span className="font-semibold">{item.skill}</span>
              {item.reason && (
                <span className="text-muted"> — {item.reason}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 small-text">{emptyText}</p>
      )}
    </div>
  );
}

function SkillList({
  title,
  skills = [],
  evidenceBySkill,
  matchedDetails = [],
  emptyText,
}) {
  return (
    <div className="mt-5 border-t border-app pt-4">
      <p className="caption">{title}</p>
      {skills.length > 0 ? (
        <p className="mt-2 body-text">{skills.join(" · ")}</p>
      ) : (
        <p className="mt-2 small-text">{emptyText}</p>
      )}

      {matchedDetails.length > 0 && (
        <div className="mt-3 space-y-1">
          {matchedDetails.slice(0, 5).map((item, idx) => {
            const evidence = evidenceBySkill?.get(item.skill.toLowerCase());
            return (
              <p key={`${item.skill}-${idx}`} className="small-text">
                <span className="font-semibold text-app">{item.skill}:</span>{" "}
                &ldquo;{evidence || item.evidence}&rdquo;
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SkillGapSkeleton() {
  return (
    <div className="panel-2 mt-5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-36" />
        </div>
        <Skeleton className="h-5 w-24" />
      </div>

      <div className="mt-4 grid items-end gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-2 h-8 w-20" />
          <Skeleton className="mt-3 h-2 w-full" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>

      <div className="mt-5 space-y-2 border-t border-app pt-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}
