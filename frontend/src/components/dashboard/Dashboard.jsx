import { useCallback, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../../api";
import { EMPTY_INTERVIEW_STATS } from "../../constants/ui";
import {
  getMatchPercentage,
  getMatchedSkills,
  getMissingSkillDetails,
  getRequiredSkills,
} from "../../lib/analysis";
import { readStoredAnalysis, saveStoredAnalysis } from "../../lib/analysisStorage";
import { clampScore, hasNumericScore } from "../../lib/format";
import {
  readRoadmapPlan,
  saveRoadmapPlan,
} from "../../lib/roadmapStorage";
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

function isSameAnalysis(current, requested) {
  if (!current || !requested) return false;
  if (requested.analysisId) {
    return current.analysisId === requested.analysisId;
  }
  return current === requested;
}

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
  const [roadmapPlan, setRoadmapPlan] = useState(() =>
    readRoadmapPlan(readStoredAnalysis())
  );
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapError, setRoadmapError] = useState("");
  const gapResultRef = useRef(gapResult);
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

  useEffect(() => {
    gapResultRef.current = gapResult;
  }, [gapResult]);

  function handleSkillsUpdated(nextSkills, uploadData) {
    // A new resume replaces the previous one, so clear any prior analysis and
    // roadmap until the new analysis succeeds.
    setGapResult(null);
    setRoadmapPlan(null);
    setRoadmapError("");
    saveStoredAnalysis(null);
    onSkillsUpdated?.(nextSkills, uploadData);
  }

  function handleGapAnalyzed(nextResult) {
    setGapResult(nextResult || null);
    setGapLoading(false);
    setRoadmapLoading(false);
    setRoadmapError("");
    saveStoredAnalysis(nextResult || null);
    setRoadmapPlan(readRoadmapPlan(nextResult));

    if (nextResult?.targetRole) {
      onTargetRoleUpdated?.(nextResult.targetRole);
    }
  }

  async function handleGenerateRoadmap() {
    if (!gapResult || roadmapLoading) return;

    const requestedAnalysis = gapResult;
    const missingSkills =
      requestedAnalysis.missingSkillDetails ??
      requestedAnalysis.missingSkills ??
      requestedAnalysis.missing ??
      [];

    setRoadmapLoading(true);
    setRoadmapError("");

    try {
      const { data } = await api.post("/resume/roadmap", {
        analysisId: requestedAnalysis.analysisId || "",
        analysisSummary: requestedAnalysis.analysis?.summary || "",
        targetRole: requestedAnalysis.targetRole || "",
        jobDescription: requestedAnalysis.jobDescription || "",
        missingSkills,
      });

      const result = data?.data;
      const savedPlan = saveRoadmapPlan({
        analysisId:
          result?.analysisId || requestedAnalysis.analysisId || null,
        targetRole: result?.targetRole || requestedAnalysis.targetRole || "",
        roadmap: result?.roadmap,
        missingSkills: result?.missingSkills || missingSkills,
        source: result?.roadmapSource || result?.source || "provided",
        analysis: requestedAnalysis.analysis || null,
        jobDescription: requestedAnalysis.jobDescription || "",
        generatedAt: new Date().toISOString(),
      });

      if (!savedPlan) {
        throw new Error("The server did not return a roadmap.");
      }

      // The plan is saved for its analysis even if the user started another
      // analysis while this request was running. Only replace the visible plan
      // and switch tabs when the analysis is still the current one.
      if (isSameAnalysis(gapResultRef.current, requestedAnalysis)) {
        setRoadmapPlan(savedPlan);
        setActiveTab("roadmap");
      }
    } catch (err) {
      if (isSameAnalysis(gapResultRef.current, requestedAnalysis)) {
        setRoadmapError(
          err?.response?.status === 401
            ? "Your session has expired. Please log in again."
            : getErrorMessage(err, "Could not generate your roadmap.")
        );
      }
    } finally {
      setRoadmapLoading(false);
    }
  }

  function handleViewRoadmap() {
    setActiveTab("roadmap");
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
  const hasResumeMatch =
    Boolean(gapResult) &&
    requiredCount > 0 &&
    hasNumericScore(gapResult.matchPercentage);
  const interviewScoreMax =
    Number(interviewStats.scoreMax) || EMPTY_INTERVIEW_STATS.scoreMax;
  const averageInterviewScore = clampScore(
    interviewStats.averageInterviewScore,
    interviewScoreMax
  );
  const interviewCount = Number(interviewStats.interviewCount) || 0;
  const hasInterviews =
    interviewCount > 0 &&
    hasNumericScore(interviewStats.averageInterviewScore);
  const hasAnySignal = hasResumeMatch || hasInterviews;
  const overallReadiness =
    hasResumeMatch && hasInterviews
      ? Math.round((resumeMatch + averageInterviewScore) / 2)
      : hasResumeMatch
        ? Math.round(resumeMatch)
        : hasInterviews
          ? Math.round(averageInterviewScore)
          : 0;
  const readinessLabel = !hasAnySignal
    ? "Not assessed yet"
    : overallReadiness >= 75
      ? "Placement ready"
      : overallReadiness >= 50
        ? "Making good progress"
        : "Keep building";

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
    <div className="app-flat min-h-screen">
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
          hasExistingResume={hasExistingResume}
          interviewStats={interviewStats}
          gapResult={gapResult}
          gapLoading={gapLoading}
          interviewLoading={interviewLoading}
          summary={summary}
        />

        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="mt-6 inline-flex flex-wrap gap-1.5 rounded-full border border-app bg-[var(--surface)] p-1.5 shadow-sm"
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
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
                    : "text-muted hover:text-app hover:bg-[var(--surface-2)]"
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
              onSkillsUpdated={handleSkillsUpdated}
              onAnalysisStart={() => {
                setGapLoading(true);
                setRoadmapError("");
              }}
              onAnalysisEnd={() => setGapLoading(false)}
              roadmapPlan={roadmapPlan}
              roadmapLoading={roadmapLoading}
              roadmapError={roadmapError}
              onGenerateRoadmap={handleGenerateRoadmap}
              onViewRoadmap={handleViewRoadmap}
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
              key={roadmapPlan?.analysisId || "no-roadmap"}
              analysis={gapResult}
              plan={roadmapPlan}
              onGoToAnalysis={() => setActiveTab("analysis")}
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
        PrepPilot · Resume analysis, roadmap and interview practice
      </footer>
    </div>
  );
}
