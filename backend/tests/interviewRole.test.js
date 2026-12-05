const test = require("node:test");
const assert = require("node:assert/strict");

const { resolveRole } = require("../services/interviewService");

test("interview role resolution keeps the role requested for the current interview", () => {
  assert.equal(resolveRole("Data Scientist", "Frontend Developer"), "Data Scientist");
  assert.equal(
    resolveRole("QA / Software Test Engineer", "Frontend Developer"),
    "QA / Software Test Engineer"
  );
  assert.equal(resolveRole("Teacher", "Data Scientist"), "Teacher");
});

test("interview role resolution falls back to the stored role when no role is requested", () => {
  assert.equal(resolveRole("", "Frontend Developer"), "Frontend Developer");
  assert.equal(
    resolveRole("Other (type your custom role)", "Frontend Developer"),
    "Frontend Developer"
  );
});
