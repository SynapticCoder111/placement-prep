/**
 * Shared UI constants used across the app shell, auth screens and dashboard.
 */
import { INTERVIEW_SCORE_MAX } from "./score";

export const EASE = [0.22, 1, 0.36, 1];

export const CHART_TOOLTIP_STYLE = {
  borderRadius: 2,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--fg)",
  fontSize: 12,
  boxShadow: "none",
};

export const EMPTY_INTERVIEW_STATS = {
  interviewScores: [],
  interviewCount: 0,
  averageInterviewScore: 0,
  scoreMax: INTERVIEW_SCORE_MAX,
};
