import { motion } from "framer-motion";
import { EASE } from "../../constants/ui";
import Metric from "./Metric";

/**
 * Compact overview: greeting, target role and the four headline metrics.
 * Detailed charts live inside the Analysis and Interview tabs.
 */
export default function WelcomePanel({
  firstName,
  email,
  targetRole,
  skills,
  interviewStats,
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
    hasAnySignal,
    matchedCount,
    requiredCount,
    readinessLabel,
  } = summary;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="panel p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="caption">Placement overview</p>
          <h1 className="h1 mt-2">Welcome back, {firstName}</h1>
          <p className="mt-1 truncate small-text">{email || "Signed in"}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="caption">Target role</p>
          <p className="mt-1 body-text font-semibold">{targetRole}</p>
          <p className="mt-1 small-text">{readinessLabel}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Overall readiness"
          value={hasAnySignal ? overallReadiness : "—"}
          hint={hasAnySignal ? "Resume and interview signal" : "Run an analysis"}
          loading={gapLoading || interviewLoading}
        />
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
    </motion.section>
  );
}
