import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import { EMPTY_INTERVIEW_STATS } from "../../constants/ui";
import {
  getMatchPercentage,
  getMatchedSkills,
  getMissingSkillDetails,
  getRequiredSkills,
} from "../../lib/analysis";
import { readStoredAnalysis, saveStoredAnalysis } from "../../lib/analysisStorage";
import { clampScore } from "../../lib/format";
import ResumeAnalysis from "../analysis/ResumeAnalysis";
import Roadmap from "../Roadmap";
import MockInterview from "../MockInterview";
import DashboardHeader from "./DashboardHeader";
import WelcomePanel from "./WelcomePanel";

const TABS = [
  { id: "analysis", label: "Analysis" },
  { id: "roadmap", label: "Roadmap" },
  { id: "interview", label: "Interview" },
];

export default function Dashboard({
  user,
  onLogout,
  onSkillsUpdated,
  onTargetRoleUpdated,
  theme,
  onToggleTheme,
}) {
  const [activeTab, setActiveTab] = useState("analysis");
  const [gapResult, setGapResult] = useState(readStoredAnalysis);
  const [gapLoading, setGapLoading] = useState(false);
  const [interviewStats, setInterviewStats] = useState(EMPTY_INTERVIEW_STATS);
  const [interviewLoading, setInterviewLoading] = useState(true);

  const name = (user?.name || "").trim() || "there";
  const firstName = name.split(/\s+/)[0];
  const skills = Array.isArray(user?.skills) ? user.skills : [];
  const analysisTargetRole = gapResult?.targetRole || user?.targetRole || "";
  const targetRole = analysisTargetRole || "No role selected";
  const hasExistingResume =
    Boolean(user?.resumeSummary) ||
    (Array.isArray(user?.resumeSkills) && user.resumeSkills.length > 0) ||
    skills.length > 0;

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
    const timer = setTimeout(refreshInterviewStats, 0);
    return () => clearTimeout(timer);
  }, [refreshInterviewStats]);

  function handleGapAnalyzed(nextResult) {
    setGapResult(nextResult || null);
    setGapLoading(false);
    saveStoredAnalysis(nextResult || null);

    if (nextResult?.targetRole) {
      onTargetRoleUpdated?.(nextResult.targetRole);
    }
  }

  function handleInterviewEvaluated(nextData) {
    if (!nextData) return;

    setInterviewStats({
      interviewScores: Array.isArray(nextData.interviewScores)
        ? nextData.interviewScores
        : [],
      interviewCount: Number(nextData.interviewCount) || 0,
      averageInterviewScore: Number(nextData.averageInterviewScore) || 0,
      scoreMax:
        Number(nextData.scoreMax) || EMPTY_INTERVIEW_STATS.scoreMax,
    });
    setInterviewLoading(false);
  }

  const matchedCount = getMatchedSkills(gapResult).length;
  const missingCount = getMissingSkillDetails(gapResult).length;
  const requiredCount =
    getRequiredSkills(gapResult).length || matchedCount + missingCount;
  const resumeMatch = getMatchPercentage(gapResult);
  const hasResumeMatch = Boolean(gapResult) && requiredCount > 0;
  const interviewScoreMax =
    Number(interviewStats.scoreMax) || EMPTY_INTERVIEW_STATS.scoreMax;
  const averageInterviewScore = clampScore(
    interviewStats.averageInterviewScore,
    interviewScoreMax
  );
  const hasInterviews = Number(interviewStats.interviewCount) > 0;
  const hasAnySignal = hasResumeMatch || hasInterviews;
  const overallReadiness =
    hasResumeMatch && hasInterviews
      ? Math.round((resumeMatch + averageInterviewScore) / 2)
      : hasResumeMatch
        ? Math.round(resumeMatch)
        : hasInterviews
          ? Math.round(averageInterviewScore)
          : 0;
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
    hasAnySignal,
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

        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="mt-6 flex flex-wrap gap-1 border-b border-app"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`dashboard-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`dashboard-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? "border-[var(--accent)] text-app"
                    : "border-transparent text-muted hover:text-app"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <div
            role="tabpanel"
            id="dashboard-panel-analysis"
            aria-labelledby="dashboard-tab-analysis"
            hidden={activeTab !== "analysis"}
          >
            <ResumeAnalysis
              targetRole={analysisTargetRole}
              hasExistingResume={hasExistingResume}
              result={gapResult}
              onAnalyzed={handleGapAnalyzed}
              onSkillsUpdated={onSkillsUpdated}
              onAnalysisStart={() => setGapLoading(true)}
              onAnalysisEnd={() => setGapLoading(false)}
              isActive={activeTab === "analysis"}
            />
          </div>

          <div
            role="tabpanel"
            id="dashboard-panel-roadmap"
            aria-labelledby="dashboard-tab-roadmap"
            hidden={activeTab !== "roadmap"}
          >
            <Roadmap
              analysis={gapResult}
              missingSkills={gapResult?.missing}
              onGoToAnalysis={() => setActiveTab("analysis")}
              isActive={activeTab === "roadmap"}
            />
          </div>

          <div
            role="tabpanel"
            id="dashboard-panel-interview"
            aria-labelledby="dashboard-tab-interview"
            hidden={activeTab !== "interview"}
          >
            <MockInterview
              key={analysisTargetRole || "no-target-role"}
              role={analysisTargetRole}
              stats={interviewStats}
              onEvaluated={handleInterviewEvaluated}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-app px-4 py-6 text-center text-xs text-muted sm:px-6">
        Placement Prep · Resume analysis, roadmap and interview practice
      </footer>
    </div>
  );
}
