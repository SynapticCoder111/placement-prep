import {
  getEvidenceMap,
  getMatchPercentage,
  getMatchedSkills,
  getMissingSkillDetails,
  getPredictedRoles,
  getReadinessScore,
  getRequiredSkills,
} from "../../lib/analysis";
import { GapSeverityChart, SkillCoverageChart } from "./AnalysisCharts";

export default function AnalysisResults({ result, isActive }) {
  if (!result) return null;

  const matched = getMatchedSkills(result);
  const required = getRequiredSkills(result);
  const missing = getMissingSkillDetails(result);
  const highPriority = missing.filter((item) => item.severity === "High");
  const mediumPriority = missing.filter((item) => item.severity === "Medium");
  const lowPriority = missing.filter((item) => item.severity === "Low");
  const predictedRoles = getPredictedRoles(result);
  const { matchedDetails, evidenceBySkill } = getEvidenceMap(result);
  const matchPercentage = getMatchPercentage(result);
  const readinessScore = getReadinessScore(result);
  const roleCoverage =
    required.length > 0
      ? Math.min(100, Math.round((matched.length / required.length) * 100))
      : 0;
  const scopeLabel =
    result.usedJobDescription || result.source === "jobDescription"
      ? "Role + job description"
      : result.requiredSkillsSource === "ai"
        ? "AI role profile"
        : "Role profile";
  const analysisSource =
    result.analysis?.source === "ai" ? "AI analysis" : "Rule-based analysis";

  return (
    <div className="mt-6 space-y-4">
      <div className="panel-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="caption">Analysis result</p>
            <h3 className="h2 mt-1">
              {result.targetRole || "Custom job description"}
            </h3>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 small-text">
              <span>{scopeLabel}</span>
              <span>{analysisSource}</span>
              {result.analysis?.model && <span>{result.analysis.model}</span>}
            </div>
          </div>

          <div className="flex gap-6">
            <div>
              <p className="caption">Match</p>
              <p className="mt-1 text-4xl font-semibold">{matchPercentage}%</p>
            </div>
            <div>
              <p className="caption">Readiness</p>
              <p className="mt-1 text-4xl font-semibold">
                {readinessScore}
                <span className="small-text"> / 100</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2 small-text">
              <span>Resume match</span>
              <span>{matchPercentage}%</span>
            </div>
            <div className="progress-track mt-1.5">
              <div
                className="progress-fill"
                style={{ width: `${matchPercentage}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 small-text">
              <span>Role coverage</span>
              <span>
                {matched.length} of {required.length}
              </span>
            </div>
            <div className="progress-track mt-1.5">
              <div
                className="progress-fill"
                style={{ width: `${roleCoverage}%` }}
              />
            </div>
          </div>
        </div>

        {result.analysis?.summary && (
          <p className="accent-rule mt-4 body-text">{result.analysis.summary}</p>
        )}
      </div>

      {isActive && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="panel-2 p-4">
            <p className="caption">Skill coverage</p>
            <SkillCoverageChart
              matched={matched.length}
              missing={missing.length}
            />
          </div>
          <div className="panel-2 p-4">
            <p className="caption">Gap severity</p>
            <GapSeverityChart
              high={highPriority.length}
              medium={mediumPriority.length}
              low={lowPriority.length}
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <PriorityCard
          title="High priority"
          subtitle="Close these first — they are core interview and role requirements."
          items={highPriority}
          emptyText="No high-priority gaps."
        />
        <PriorityCard
          title="Lower priority"
          subtitle="Medium and low severity gaps. Learn these after the core skills."
          items={[...mediumPriority, ...lowPriority]}
          emptyText="No lower-priority gaps."
        />
      </div>

      <div className="panel-2 p-4 sm:p-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="caption">Matched skills</p>
            {matched.length > 0 ? (
              <p className="mt-2 body-text">{matched.join(" · ")}</p>
            ) : (
              <p className="mt-2 small-text">No required skills matched yet.</p>
            )}

            {matchedDetails.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer small-text">
                  View resume evidence
                </summary>
                <div className="mt-2 space-y-1.5">
                  {matchedDetails.slice(0, 6).map((item, index) => {
                    const evidence =
                      evidenceBySkill.get(String(item.skill || "").toLowerCase()) ||
                      item.evidence;
                    return (
                      <p
                        key={`${item.skill}-${index}`}
                        className="small-text"
                      >
                        <span className="font-semibold text-app">
                          {item.skill}:
                        </span>{" "}
                        &ldquo;{evidence}&rdquo;
                      </p>
                    );
                  })}
                </div>
              </details>
            )}
          </div>

          <div>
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
        </div>
      </div>

      {predictedRoles.length > 0 && (
        <div className="panel-2 p-4 sm:p-5">
          <p className="caption">Predicted role options</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {predictedRoles.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className="border border-app p-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{item.role}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    {item.fitLevel || "Moderate"}
                  </span>
                </div>
                {item.reason && (
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {item.reason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PriorityCard({ title, subtitle, items = [], emptyText }) {
  return (
    <div className="panel-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="h3">{title}</h4>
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
