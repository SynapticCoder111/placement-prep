import { motion } from "framer-motion";
import { EASE } from "../../constants/ui";
import Metric from "./Metric";
import { ReadinessGauge, ScoreLine } from "./ReadinessGauge";
import { InterviewScoreChart, SkillGapPie } from "./DashboardCharts";

/**
 * Overview card: greeting, KPI strip, readiness score and the two charts.
 */
export default function WelcomePanel({
  firstName,
  email,
  targetRole,
  skills,
  interviewStats,
  gapResult,
  gapLoading,
  interviewLoading,
  summary,
}) {
  const {
    resumeMatch,
    hasResumeMatch,
    averageInterviewScore,
    hasInterviews,
    overallReadiness,
    matchedCount,
    missingCount,
    requiredCount,
    readinessLabel,
  } = summary;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="panel p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-5 border-b border-app pb-5">
        <div className="min-w-0">
          <p className="caption">Placement overview</p>
          <h1 className="h1 mt-2">Welcome back, {firstName}</h1>
          <p className="mt-2 truncate small-text">{email || "Signed in"}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="caption">Target role</p>
          <p className="mt-1 body-text font-semibold">{targetRole}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 small-text">
        <span>{skills.length} skills detected</span>
        <span>{interviewStats.interviewCount} interviews completed</span>
        <span>{readinessLabel}</span>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Metric
          label="Resume match"
          value={hasResumeMatch ? `${Math.round(resumeMatch)}%` : "—"}
          hint={
            hasResumeMatch
              ? `${matchedCount} of ${requiredCount} skills`
              : "Run an analysis"
          }
          loading={gapLoading}
        />
        <Metric
          label="Interview average"
          value={hasInterviews ? `${Math.round(averageInterviewScore)}` : "—"}
          hint={
            hasInterviews
              ? `${interviewStats.interviewCount} answered`
              : "No attempts yet"
          }
          loading={interviewLoading}
        />
        <Metric
          label="Skills detected"
          value={skills.length}
          hint="From your latest resume"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="panel-2 p-4 sm:p-5">
          <p className="caption">Overall readiness</p>
          <div className="mt-4">
            <ReadinessGauge score={overallReadiness} />
          </div>
          <p className="mt-3 body-text font-semibold">{readinessLabel}</p>
          <p className="mt-1 small-text">
            Keep closing the high-priority gaps and practicing interviews to
            push this score higher.
          </p>

          <div className="mt-5 space-y-3">
            <ScoreLine
              label="Resume match"
              value={
                hasResumeMatch ? `${Math.round(resumeMatch)}%` : "Not analysed"
              }
              bar={hasResumeMatch ? resumeMatch : 0}
            />
            <ScoreLine
              label="Interview average"
              value={
                hasInterviews
                  ? `${Math.round(averageInterviewScore)}%`
                  : "Not started"
              }
              bar={hasInterviews ? averageInterviewScore : 0}
            />
          </div>
        </div>

        <div className="panel-2 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="caption">Skill gap snapshot</p>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
              {gapResult?.source === "jobDescription"
                ? "Custom JD"
                : "Target role"}
            </span>
          </div>
          <SkillGapPie matched={matchedCount} missing={missingCount} />
        </div>
      </div>

      <div className="panel-2 mt-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="caption">Interview score history</p>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
            {hasInterviews
              ? `${interviewStats.interviewCount} attempts`
              : "No attempts"}
          </span>
        </div>
        <InterviewScoreChart scores={interviewStats.interviewScores} />
      </div>
    </motion.section>
  );
}
