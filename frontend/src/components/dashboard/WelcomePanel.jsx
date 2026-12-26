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
  hasExistingResume,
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
          label="Overall Readiness"
          value={hasAnySignal ? overallReadiness : "Not yet available"}
          unit={hasAnySignal ? "/ 100" : undefined}
          compact={!hasAnySignal}
          hint={
            hasAnySignal
              ? "Resume + interview signals"
              : "Run an analysis or mock interview"
          }
          explanation="Equal-weight average of Resume Match and Interview Average when both exist; otherwise it uses the available score. It is not the weighted Resume Readiness in Analysis."
          loading={gapLoading || interviewLoading}
        />
        <Metric
          label="Resume Match"
          value={hasResumeMatch ? Math.round(resumeMatch) : "Not yet available"}
          unit={hasResumeMatch ? "%" : undefined}
          compact={!hasResumeMatch}
          hint={
            hasResumeMatch
              ? `${matchedCount} of ${requiredCount} required skills`
              : "No analysis yet"
          }
          explanation="Percentage of required skills found in your resume for this analysis. Every required skill counts equally."
          loading={gapLoading}
        />
        <Metric
          label="Interview Average"
          value={hasInterviews ? Math.round(averageInterviewScore) : "Not yet available"}
          unit={hasInterviews ? "/ 100" : undefined}
          compact={!hasInterviews}
          hint={
            hasInterviews
              ? `${interviewStats.interviewCount} saved answer${
                  Number(interviewStats.interviewCount) === 1 ? "" : "s"
                }`
              : "No saved answers"
          }
          explanation="Mean of all saved mock-interview scores on this account, across every role. It is not filtered to the selected role."
          loading={interviewLoading}
        />
        <Metric
          label="Skills Detected"
          value={hasExistingResume ? skills.length : "Not yet available"}
          compact={!hasExistingResume}
          hint={
            hasExistingResume
              ? "From your latest resume"
              : "No resume uploaded"
          }
          explanation="Count of distinct skills detected in your latest uploaded resume."
        />
      </div>
    </motion.section>
  );
}
