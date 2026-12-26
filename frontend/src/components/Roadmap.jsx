import { useState } from "react";
import { normalizeMissingSkills } from "../lib/analysis";
import { getRoadmapProgressKey } from "../lib/roadmapStorage";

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

function readStoredProgress(storageKey) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function persistProgress(storageKey, progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Progress persistence is a nice-to-have; ignore storage failures.
  }
}

function sourceLabel(source) {
  if (source === "ai") return "AI plan";
  if (source === "rules") return "Generated plan";
  if (source === "analysis") return "From analysis";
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

export default function Roadmap({ analysis = null, plan = null, onGoToAnalysis } = {}) {
  const progressStorageKey = getRoadmapProgressKey(plan);
  const [checked, setChecked] = useState(() =>
    readStoredProgress(progressStorageKey)
  );

  function toggleStep(monthKey, step) {
    const key = progressKey(monthKey, step);

    setChecked((current) => {
      const next = { ...current, [key]: !current[key] };
      persistProgress(progressStorageKey, next);
      return next;
    });
  }

  function resetProgress() {
    setChecked((current) => {
      const next = { ...current };
      const roadmap = normalizeRoadmap(plan?.roadmap);

      for (const month of MONTHS) {
        for (const step of roadmap[month.key] || []) {
          delete next[progressKey(month.key, step)];
        }
      }

      persistProgress(progressStorageKey, next);
      return next;
    });
  }

  const roadmap = normalizeRoadmap(plan?.roadmap);
  const missing = normalizeMissingSkills(plan?.missingSkills);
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

        {plan && totalSteps > 0 && (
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

      {!plan && (
        <EmptyState
          title={
            analysis
              ? "Generate the roadmap in Analysis"
              : "Run a resume analysis first"
          }
          copy={
            analysis
              ? "Your analysis is ready. Open the Analysis tab and click Generate roadmap to build your three-month plan."
              : "Run a resume analysis first so the roadmap can be built from your actual gaps."
          }
          actionLabel={onGoToAnalysis ? "Go to analysis" : ""}
          onAction={onGoToAnalysis}
        />
      )}

      {plan && (
        <>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 small-text">
            <span>{sourceLabel(plan.source)}</span>
            <span>{plan.targetRole || "Your target role"}</span>
          </div>

          {plan.analysis?.summary && (
            <p className="accent-rule mt-4 body-text">
              {plan.analysis.summary}
            </p>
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
                {plan.targetRole || "this target"}. Keep building projects and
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
