const test = require("node:test");
const assert = require("node:assert/strict");

const { INTERVIEW_EVAL_SCHEMA } = require("../constants/aiSchemas");
const {
  INTERVIEW_LLM_SCORE_MAX,
  INTERVIEW_SCORE_MAX,
} = require("../constants/score");
const {
  buildEvaluationSystemPrompt,
  buildEvaluationUserContent,
  mockEvaluation,
  normalizeEvaluation,
  summarizeInterviewScores,
} = require("../services/interviewService");
const { normalizeScore } = require("../utils/score");

const rawEvaluation = (score) => ({
  score,
  strengths: ["Clear answer"],
  improvements: ["Add one more example"],
  recommendedTopics: ["Testing"],
});

test("the evaluator contract is an explicit 0-10 score", () => {
  assert.equal(INTERVIEW_LLM_SCORE_MAX, 10);
  assert.equal(INTERVIEW_SCORE_MAX, 100);
  assert.equal(INTERVIEW_EVAL_SCHEMA.properties.score.minimum, 0);
  assert.equal(INTERVIEW_EVAL_SCHEMA.properties.score.maximum, 10);
});

test("an 8/10 evaluator score becomes 80/100 exactly once", () => {
  const result = normalizeEvaluation(
    rawEvaluation(8),
    "Mobile App Developer"
  );

  assert.equal(result.score, 80);
  assert.equal(result.score / 100, 0.8);
});

test("an 8/100 score stays 8/100 when the source scale is known", () => {
  const result = normalizeEvaluation(
    rawEvaluation(8),
    "Mobile App Developer",
    [],
    INTERVIEW_SCORE_MAX
  );

  assert.equal(result.score, 8);
  assert.equal(normalizeScore(8, INTERVIEW_SCORE_MAX), 8);
});

test("stored interview history is on the 0-100 contract and is not rescaled", () => {
  const stats = summarizeInterviewScores([8, 80]);

  assert.deepEqual(stats.interviewScores, [8, 80]);
  assert.equal(stats.averageInterviewScore, 44);
  assert.equal(stats.scoreMax, 100);
});

test("mock evaluations already use the 0-100 contract", () => {
  const result = mockEvaluation(
    "Tell me about a project.",
    "I built a small app and tested it.",
    "Mobile App Developer",
    []
  );

  assert.ok(result.score >= 30 && result.score <= 95);
});

test("the evaluation prompt accepts Kotlin alone for Swift/Kotlin questions", () => {
  const systemPrompt = buildEvaluationSystemPrompt("Mobile App Developer", []);
  const userContent = buildEvaluationUserContent(
    "Mobile App Developer",
    "How would you choose between Swift and Kotlin?",
    "I would use Kotlin."
  );

  assert.match(systemPrompt, /0 to 10/i);
  assert.match(systemPrompt, /Swift or Kotlin/i);
  assert.match(systemPrompt, /either language alone/i);
  assert.match(systemPrompt, /do not lower the score/i);
  assert.match(systemPrompt, /do not list the missing comparison as an improvement/i);
  assert.match(userContent, /Kotlin-only or Swift-only answer fully satisfies/i);
  assert.match(userContent, /Put any mention of the other language in recommendedTopics/i);
});
