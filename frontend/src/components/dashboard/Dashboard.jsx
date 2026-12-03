import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import { EMPTY_INTERVIEW_STATS } from "../../constants/ui";
import ResumeUpload from "../ResumeUpload";
import SkillGap from "../SkillGap";
import Roadmap from "../Roadmap";
import MockInterview from "../MockInterview";
import { Reveal } from "../ui";
import DashboardHeader from "./DashboardHeader";
import WelcomePanel from "./WelcomePanel";

export default function Dashboard({
  user,
  onLogout,
  onSkillsUpdated,
  theme,
  onToggleTheme,
}) {
  const [gapResult, setGapResult] = useState(null);
  const [gapLoading, setGapLoading] = useState(true);
  const [interviewStats, setInterviewStats] = useState(EMPTY_INTERVIEW_STATS);
  const [interviewLoading, setInterviewLoading] = useState(true);

  const name = (user?.name || "").trim() || "there";
  const firstName = name.split(/\s+/)[0];
  const skills = Array.isArray(user?.skills) ? user.skills : [];
  const targetRole =
    user?.targetRole || gapResult?.targetRole || "No role selected";

  const refreshGap = useCallback(async () => {
    setGapLoading(true);

    try {
      const { data } = await api.post("/resume/analyze", {
        jobDescription: "",
      });
      setGapResult(data?.data || null);
    } catch (err) {
      if (err?.response?.status === 400) setGapResult(null);
    } finally {
      setGapLoading(false);
    }
  }, []);

  const refreshInterviewStats = useCallback(async () => {
    setInterviewLoading(true);

    try {
      const { data } = await api.get("/ai/stats");
      setInterviewStats(data?.data ?? EMPTY_INTERVIEW_STATS);
    } catch {
      // Keep the empty state if stats cannot be loaded.
    } finally {
      setInterviewLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer so the mount effect does not synchronously trigger state updates.
    const timer = setTimeout(() => {
      refreshGap();
      refreshInterviewStats();
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshGap, refreshInterviewStats]);

  function handleResumeUploaded(nextSkills, uploadData) {
    // The previous gap belongs to the old resume, so clear it and recompute.
    setGapResult(null);
    onSkillsUpdated?.(nextSkills, uploadData);
    refreshGap();
  }

  function handleGapAnalyzed(nextResult) {
    setGapResult(nextResult || null);
    setGapLoading(false);
  }

  function handleInterviewEvaluated(nextData) {
    if (!nextData) return;

    setInterviewStats({
      interviewScores: Array.isArray(nextData.interviewScores)
        ? nextData.interviewScores
        : [],
      interviewCount: Number(nextData.interviewCount) || 0,
      averageInterviewScore: Number(nextData.averageInterviewScore) || 0,
    });
    setInterviewLoading(false);
  }

  const resumeMatch = Number(gapResult?.matchPercentage);
  const hasResumeMatch = Boolean(gapResult) && Number.isFinite(resumeMatch);
  const averageInterviewScore =
    Number(interviewStats.averageInterviewScore) || 0;
  const hasInterviews = Number(interviewStats.interviewCount) > 0;
  const overallReadiness =
    hasResumeMatch && hasInterviews
      ? Math.round((resumeMatch + averageInterviewScore) / 2)
      : hasResumeMatch
        ? Math.round(resumeMatch)
        : hasInterviews
          ? Math.round(averageInterviewScore)
          : 0;
  const matchedCount = Array.isArray(gapResult?.matched)
    ? gapResult.matched.length
    : Array.isArray(gapResult?.matchedSkills)
      ? gapResult.matchedSkills.length
      : 0;
  const missingCount = Array.isArray(gapResult?.missing)
    ? gapResult.missing.length
    : Array.isArray(gapResult?.missingSkills)
      ? gapResult.missingSkills.length
      : 0;
  const requiredCount = Array.isArray(gapResult?.requiredSkills)
    ? gapResult.requiredSkills.length
    : matchedCount + missingCount;
  const readinessLabel =
    overallReadiness >= 75
      ? "Placement ready"
      : overallReadiness >= 50
        ? "Making good progress"
        : overallReadiness > 0
          ? "Keep building"
          : "Not assessed yet";

  const summary = {
    resumeMatch,
    hasResumeMatch,
    averageInterviewScore,
    hasInterviews,
    overallReadiness,
    matchedCount,
    missingCount,
    requiredCount,
    readinessLabel,
  };

  return (
    <div className="min-h-screen">
      <DashboardHeader
        name={name}
        email={user?.email}
        onLogout={onLogout}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <WelcomePanel
          firstName={firstName}
          email={user?.email}
          targetRole={targetRole}
          skills={skills}
          interviewStats={interviewStats}
          gapResult={gapResult}
          gapLoading={gapLoading}
          interviewLoading={interviewLoading}
          summary={summary}
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Reveal delay={0.02}>
            <ResumeUpload onUploaded={handleResumeUploaded} />
          </Reveal>

          <Reveal delay={0.08}>
            <SkillGap
              targetRole={user?.targetRole}
              result={gapResult}
              onAnalyzed={handleGapAnalyzed}
            />
          </Reveal>
        </div>

        <Reveal delay={0.06} className="mt-6">
          <Roadmap analysis={gapResult} missingSkills={gapResult?.missing} />
        </Reveal>

        <Reveal delay={0.06} className="mt-6">
          <MockInterview onEvaluated={handleInterviewEvaluated} />
        </Reveal>
      </main>

      <footer className="border-t border-app px-4 py-6 text-center text-xs text-muted sm:px-6">
        Placement Prep · Resume parsing, skill-gap analysis and interview
        practice
      </footer>
    </div>
  );
}
