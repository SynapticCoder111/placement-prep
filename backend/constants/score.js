/**
 * The public interview score contract is an integer from 0 to 100.
 *
 * The LLM evaluator is prompted to return a score from 0 to 10. That source
 * scale is converted exactly once, in the backend, before the score is stored
 * or returned by the API. Mock evaluations already use the 0-100 contract and
 * are not converted again.
 */
const INTERVIEW_SCORE_MAX = 100;
const INTERVIEW_LLM_SCORE_MAX = 10;

module.exports = {
  INTERVIEW_SCORE_MAX,
  INTERVIEW_LLM_SCORE_MAX,
};
