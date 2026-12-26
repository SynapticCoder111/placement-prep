/**
 * AI controller.
 *
 * Business logic lives in ../services/interviewService and
 * ../services/gapAnalysisService. This module keeps the HTTP endpoints and
 * the legacy exports that older imports may still use.
 */

const {
  getInterviewQuestion,
  getInterviewStats,
  evaluateAnswer,
} = require("../services/interviewService");
const {
  transcribeInterviewAudio,
  cleanupInterviewTranscript,
} = require("../services/speechService");
const { analyzeSkillGapWithAI } = require("../services/gapAnalysisService");

module.exports = {
  getInterviewQuestion,
  getInterviewStats,
  evaluateAnswer,
  transcribeInterviewAudio,
  cleanupInterviewTranscript,
  analyzeSkillGapWithAI,
};
