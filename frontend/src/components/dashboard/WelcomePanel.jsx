import { motion } from "framer-motion";
import {
  BarChart3,
  Bot,
  FileText,
  Gauge,
  Layers3,
  PieChart as PieChartIcon,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { EASE } from "../../constants/ui";
import { StatPill } from "../ui";
import Metric from "./Metric";
import { ReadinessGauge, ScoreLine } from "./ReadinessGauge";
import { InterviewScoreChart, SkillGapPie } from "./DashboardCharts";

/**
 * Hero card: greeting, KPI strip, readiness gauge and the two overview charts.
 */
export default function WelcomePanel({
  firstName,
  email,
  initials,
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
      transition={{ duration: 0.55, ease: EASE }}
      className="glass-panel relative overflow-hidden rounded-[2rem]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-indigo-500/15 blur-[100px]"
      />

      <div className="relative grid gap-7 p-5 sm:p-7 lg:grid-cols-[1.35fr_1fr] lg:p-8">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200">
                <Sparkles className="h-3 w-3" />
                Placement command center
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
                <ShieldCheck className="h-3 w-3" />
                {readinessLabel}
              </span>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-fuchsia-600 text-xl font-bold text-white shadow-xl shadow-indigo-950/40 ring-1 ring-white/15">
                {initials}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Welcome back, {firstName}
                </h1>
                <p className="truncate text-sm text-slate-400">
                  {email || "Signed in"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <StatPill icon={Target}>{targetRole}</StatPill>
              <StatPill icon={Layers3} tone="slate">
                {skills.length} skills
              </StatPill>
              <StatPill icon={Bot} tone="emerald">
                {interviewStats.interviewCount} interviews
              </StatPill>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Metric
              icon={FileText}
              label="Resume match"
              value={hasResumeMatch ? `${Math.round(resumeMatch)}%` : "—"}
              hint={
                hasResumeMatch
                  ? `${matchedCount} of ${requiredCount} skills`
                  : "Run an analysis"
              }
              loading={gapLoading}
              tone="indigo"
            />
            <Metric
              icon={TrendingUp}
              label="Interview average"
              value={hasInterviews ? `${Math.round(averageInterviewScore)}` : "—"}
              hint={
                hasInterviews
                  ? `${interviewStats.interviewCount} answered`
                  : "No attempts yet"
              }
              loading={interviewLoading}
              tone="emerald"
            />
            <Metric
              icon={Layers3}
              label="Skills detected"
              value={skills.length}
              hint="From your latest resume"
              tone="cyan"
            />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-indigo-400/15 bg-gradient-to-br from-indigo-600/25 via-slate-900/80 to-slate-950 p-5 shadow-2xl shadow-slate-950/50 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-indigo-400/20 blur-3xl"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-200">
                Overall placement readiness
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Resume match blended with interview performance
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-indigo-200">
              <Gauge className="h-5 w-5" />
            </div>
          </div>

          <div className="relative mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <ReadinessGauge score={overallReadiness} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {readinessLabel}
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Keep closing the high-priority gaps and practicing interviews to
                push this score higher.
              </p>

              <div className="mt-4 space-y-2.5">
                <ScoreLine
                  label="Resume match"
                  value={
                    hasResumeMatch
                      ? `${Math.round(resumeMatch)}%`
                      : "Not analysed"
                  }
                  bar={hasResumeMatch ? resumeMatch : 0}
                  color="bg-emerald-400"
                />
                <ScoreLine
                  label="Interview average"
                  value={
                    hasInterviews
                      ? `${Math.round(averageInterviewScore)}%`
                      : "Not started"
                  }
                  bar={hasInterviews ? averageInterviewScore : 0}
                  color="bg-cyan-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative grid gap-4 border-t border-white/10 bg-slate-950/25 p-5 sm:grid-cols-2 lg:p-6">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-emerald-300" />
              <p className="text-sm font-semibold text-white">
                Skill gap snapshot
              </p>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
              {gapResult?.source === "jobDescription" ? "Custom JD" : "Target role"}
            </span>
          </div>
          <SkillGapPie matched={matchedCount} missing={missingCount} />
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-cyan-300" />
              <p className="text-sm font-semibold text-white">
                Interview score history
              </p>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
              {hasInterviews
                ? `${interviewStats.interviewCount} attempts`
                : "No attempts"}
            </span>
          </div>
          <InterviewScoreChart scores={interviewStats.interviewScores} />
        </div>
      </div>
    </motion.section>
  );
}
