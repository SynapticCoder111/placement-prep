import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL, getErrorMessage } from "../api";
import { normalizeMissingSkills } from "../lib/analysis";
import { Skeleton } from "./ui";

const PROGRESS_KEY = "roadmapProgress";

const MONTHS = [
  {
    key: "month1",
    label: "Month 1",
    title: "Foundation & setup",
    hint: "Build the base skills and set up a repeatable study workflow.",
  },
  {
    key: "month2",
    label: "Month 2",
    title: "Build & integrate",
    hint: "Apply the fundamentals in role-specific features and projects.",
  },
  {
    key: "month3",
    label: "Month 3",
    title: "Interview prep & portfolio",
    hint: "Practice DSA and mock interviews, then ship a portfolio-ready project.",
  },
];

const EMPTY_ROADMAP = {
  month1: [],
  month2: [],
  month3: [],
};

function progressKey(monthKey, step) {
  return `${monthKey}::${step}`;
}

function readStoredProgress() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function persistProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Progress persistence is a nice-to-have; ignore storage failures.
  }
}

function sourceLabel(source) {
  if (source === "jobDescription") return "Custom JD";
  if (source === "provided") return "Latest analysis";
  return "Role profile";
}

function normalizeRoadmap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...EMPTY_ROADMAP };
  }

  return MONTHS.reduce((result, month) => {
    const items = Array.isArray(raw[month.key]) ? raw[month.key] : [];
    result[month.key] = items
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim());
    return result;
  }, {});
}

export default function Roadmap({
  analysis = null,
  missingSkills,
  onGoToAnalysis,
  isActive = true,
} = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [checked, setChecked] = useState(readStoredProgress);

  const loadRoadmap = useCallback(async () => {
    // The gap-analysis response already contains the detailed roadmap, so
    // render it immediately without a second API call.
    if (
      analysis?.roadmap &&
      typeof analysis.roadmap === "object" &&
      !Array.isArray(analysis.roadmap)
    ) {
      setData({
        targetRole: analysis.targetRole || "",
        roadmap: normalizeRoadmap(analysis.roadmap),
        missingSkills: normalizeMissingSkills(
          analysis.missingSkills ?? analysis.missing
        ),
        source: analysis.source,
        analysis: analysis.analysis || null,
      });
      setLoading(false);
      setError("");
      setNotice("");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setData(null);
      setLoading(false);
      setError("You are not logged in. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const payload =
        Array.isArray(missingSkills) && missingSkills.length > 0
          ? { missingSkills }
          : {};

      const { data: response } = await axios.post(
        `${API_BASE_URL}/resume/roadmap`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const result = response?.data || null;

      setData({
        targetRole: result?.targetRole || "",
        roadmap: normalizeRoadmap(result?.roadmap),
        missingSkills: normalizeMissingSkills(
          result?.missingSkills ?? result?.missingSkillNames
        ),
        source: result?.source,
        analysis: null,
      });
    } catch (err) {
      setData(null);

      if (err?.response?.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err?.response?.status === 400) {
        setNotice(
          "Run a resume analysis first so the roadmap can be built from your actual gaps."
        );
      } else {
        setError(getErrorMessage(err, "Could not generate your roadmap."));
      }
    } finally {
      setLoading(false);
    }
  }, [analysis, missingSkills]);

  useEffect(() => {
    if (!isActive) return undefined;

    // Defer so the mount effect does not synchronously trigger state updates.
    const timer = setTimeout(loadRoadmap, 0);
    return () => clearTimeout(timer);
  }, [isActive, loadRoadmap]);

  function toggleStep(monthKey, step) {
    const key = progressKey(monthKey, step);

    setChecked((current) => {
      const next = { ...current, [key]: !current[key] };
      persistProgress(next);
      return next;
    });
  }

  function resetProgress() {
    setChecked((current) => {
      const next = { ...current };
      const roadmap = data?.roadmap || EMPTY_ROADMAP;

      for (const month of MONTHS) {
        for (const step of roadmap[month.key] || []) {
          delete next[progressKey(month.key, step)];
        }
      }

      persistProgress(next);
      return next;
    });
  }

  const roadmap = normalizeRoadmap(data?.roadmap);
  const missing = Array.isArray(data?.missingSkills) ? data.missingSkills : [];
  const totalSteps = MONTHS.reduce(
    (total, month) => total + roadmap[month.key].length,
    0
  );
  const completedSteps = MONTHS.reduce(
    (total, month) =>
      total +
      roadmap[month.key].filter((step) => checked[progressKey(month.key, step)])
        .length,
    0
  );
  const progress =
    totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  return (
    <section className="panel p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="caption">Roadmap</p>
          <h2 className="h2 mt-1">Personalized preparation roadmap</h2>
          <p className="mt-1 small-text">
            A three-month plan built from your highest-priority skill gaps.
            Check items off as you complete them — progress is saved in this
            browser.
          </p>
        </div>

        {data && totalSteps > 0 && (
          <button
            type="button"
            onClick={resetProgress}
            disabled={completedSteps === 0}
            className="btn btn-secondary btn-sm"
          >
            Reset progress
          </button>
        )}
      </header>

      {loading && <RoadmapSkeleton />}

      {!loading && notice && (
        <EmptyState
          title="Run a resume analysis first"
          copy={notice}
          actionLabel={onGoToAnalysis ? "Go to analysis" : ""}
          onAction={onGoToAnalysis}
        />
      )}

      {!loading && error && (
        <p role="alert" className="mt-5 text-sm text-danger">
          {error}
        </p>
      )}

      {!loading && !notice && !error && data && (
        <>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 small-text">
            <span>{sourceLabel(data.source)}</span>
            <span>{data.targetRole || "Your target role"}</span>
            {data.analysis?.source === "ai" && <span>AI plan</span>}
          </div>

          {data.analysis?.summary && (
            <p className="accent-rule mt-4 body-text">{data.analysis.summary}</p>
          )}

          {missing.length > 0 && (
            <div className="panel-2 mt-5 p-4">
              <p className="caption">Skill gaps driving this plan</p>
              <ul className="list-dash mt-2 space-y-1.5">
                {missing.map((item) => (
                  <li key={item.skill} className="text-sm leading-6">
                    <span className="font-semibold">{item.skill}</span>
                    <span className="text-muted">
                      {" "}
                      · {item.severity} priority
                    </span>
                    {item.reason && (
                      <span className="text-muted"> — {item.reason}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {totalSteps > 0 && (
            <div className="panel-2 mt-5 p-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="caption">Overall preparation progress</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight">
                    {progress}%
                  </p>
                </div>
                <p className="small-text">
                  {completedSteps} of {totalSteps} tasks complete
                </p>
              </div>
              <div className="progress-track mt-3">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {totalSteps === 0 ? (
            <div className="panel-2 mt-5 p-4">
              <p className="h3">No skill gaps found</p>
              <p className="mt-1 body-text text-muted">
                You already match every requirement for{" "}
                {data.targetRole || "this target"}. Keep building projects and
                revisit this roadmap when you change roles.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-3">
              {MONTHS.map((month, index) => {
                const items = roadmap[month.key];
                const done = items.filter((step) =>
                  checked[progressKey(month.key, step)]
                ).length;
                const complete = items.length > 0 && done === items.length;
                const monthProgress =
                  items.length > 0 ? Math.round((done / items.length) * 100) : 0;

                return (
                  <section
                    key={month.key}
                    className={`panel-2 flex flex-col p-4 ${
                      complete ? "border-[var(--accent)]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center border text-xs font-semibold ${
                            complete
                              ? "border-[var(--accent)] text-accent"
                              : "border-app text-muted"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <p className="caption">{month.label}</p>
                          <h3 className="h3 mt-1">{month.title}</h3>
                        </div>
                      </div>
                      <span className="small-text">
                        {done}/{items.length}
                      </span>
                    </div>

                    <p className="mt-2 small-text">{month.hint}</p>
                    <div className="progress-track mt-3">
                      <div
                        className="progress-fill"
                        style={{ width: `${monthProgress}%` }}
                      />
                    </div>

                    {items.length > 0 ? (
                      <ul className="mt-3 flex-1">
                        {items.map((step) => {
                          const key = progressKey(month.key, step);
                          const isDone = Boolean(checked[key]);

                          return (
                            <li key={key}>
                              <label className="flex cursor-pointer items-start gap-3 border-t border-app py-2">
                                <input
                                  type="checkbox"
                                  checked={isDone}
                                  onChange={() => toggleStep(month.key, step)}
                                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
                                />
                                <span
                                  className={`text-sm leading-6 ${
                                    isDone
                                      ? "text-muted line-through"
                                      : "text-app"
                                  }`}
                                >
                                  {step}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-3 small-text">
                        No tasks scheduled for this month.
                      </p>
                    )}

                    {complete && (
                      <p className="mt-3 border-t border-app pt-2 text-xs font-semibold text-accent">
                        Month complete
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function EmptyState({ title, copy, actionLabel, onAction }) {
  return (
    <div className="panel-2 mt-5 p-5">
      <p className="h3">{title}</p>
      <p className="mt-1 body-text text-muted">{copy}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn btn-primary mt-4"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function RoadmapSkeleton() {
  return (
    <div className="mt-5 space-y-4">
      <div className="panel-2 p-4">
        <div className="flex items-end justify-between gap-2">
          <div className="space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-8 w-20" />
          </div>
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="mt-3 h-2 w-full" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="panel-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
              <Skeleton className="h-5 w-12" />
            </div>
            <Skeleton className="mt-3 h-2 w-full" />
            <div className="mt-3 space-y-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
