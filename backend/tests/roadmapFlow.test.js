const { describe, it, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const {
  GAP_ENRICHMENT_SCHEMA,
  RESUME_ANALYSIS_SCHEMA,
  ROADMAP_PLAN_SCHEMA,
} = require("../constants/aiSchemas");
const { buildAnalysisId } = require("../utils/analysisId");
const { generateRoadmapPlan } = require("../services/roadmapService");
const { generateRoadmap } = require("../controllers/resumeController");
const User = require("../models/User");

describe("analysis and roadmap separation", () => {
  it("does not ask the analysis schemas for a roadmap", () => {
    assert.equal(RESUME_ANALYSIS_SCHEMA.required.includes("roadmap"), false);
    assert.equal("roadmap" in RESUME_ANALYSIS_SCHEMA.properties, false);
    assert.equal(GAP_ENRICHMENT_SCHEMA.required.includes("roadmap"), false);
    assert.equal("roadmap" in GAP_ENRICHMENT_SCHEMA.properties, false);
    assert.deepEqual(ROADMAP_PLAN_SCHEMA.required, [
      "month1",
      "month2",
      "month3",
    ]);
  });

  it("builds stable analysis IDs and separates resume, role, or JD changes", () => {
    const base = {
      resumeText: "React and JavaScript portfolio projects.",
      targetRole: "Frontend Developer",
      jobDescription: "TypeScript and Docker",
    };

    const first = buildAnalysisId(base);
    const second = buildAnalysisId({ ...base });
    const differentResume = buildAnalysisId({
      ...base,
      resumeText: "Python data pipelines and SQL dashboards.",
    });
    const differentRole = buildAnalysisId({
      ...base,
      targetRole: "Backend Developer",
    });
    const differentJd = buildAnalysisId({
      ...base,
      jobDescription: "React and accessibility",
    });

    assert.match(first, /^analysis_[a-f0-9]{24}$/);
    assert.equal(first, second);
    assert.notEqual(first, differentResume);
    assert.notEqual(first, differentRole);
    assert.notEqual(first, differentJd);
  });
});

describe("generateRoadmapPlan", () => {
  const savedEnv = {};

  beforeEach(() => {
    for (const key of ["GROQ_API_KEY", "OPENAI_API_KEY"]) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    mock.restoreAll();
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("uses one explicit roadmap request with the completed-analysis context", async () => {
    process.env.GROQ_API_KEY = "test-roadmap-key";
    let captured = null;

    const result = await generateRoadmapPlan({
      targetRole: "Frontend Developer",
      missingSkills: [
        {
          skill: "TypeScript",
          severity: "High",
          reason: "Required by the job description.",
        },
      ],
      jobDescription: "Build typed React applications and Docker services.",
      analysisSummary: "Strong React foundation; TypeScript is the top gap.",
      _callLlmJson: async (request) => {
        captured = request;
        return {
          ok: true,
          model: "openai/gpt-oss-120b",
          provider: "groq",
          data: {
            month1: ["Learn TypeScript fundamentals"],
            month2: ["Build a typed React feature"],
            month3: ["Ship a typed portfolio project and practice interviews"],
          },
        };
      },
    });

    assert.equal(result.source, "ai");
    assert.equal(result.roadmap.month1[0], "Learn TypeScript fundamentals");
    assert.equal(captured.schemaName, "roadmap_plan");
    assert.match(captured.messages[0].content, /three-month study plan/i);
    assert.match(captured.messages[1].content, /Frontend Developer/);
    assert.match(captured.messages[1].content, /TypeScript/);
    assert.match(captured.messages[1].content, /Docker services/);
    assert.match(captured.messages[1].content, /top gap/);
  });

  it("falls back to the local roadmap generator when no LLM is configured", async () => {
    const result = await generateRoadmapPlan({
      targetRole: "Frontend Developer",
      missingSkills: [{ skill: "TypeScript", severity: "High" }],
      _callLlmJson: async () => {
        throw new Error("LLM should not be called without a key");
      },
    });

    assert.equal(result.source, "rules");
    assert.ok(result.roadmap.month1.length > 0);
    assert.ok(result.roadmap.month3.length > 0);
  });

  it("does not call the LLM when the analysis found no gaps", async () => {
    process.env.GROQ_API_KEY = "test-roadmap-key";
    let calls = 0;

    const result = await generateRoadmapPlan({
      targetRole: "Frontend Developer",
      missingSkills: [],
      _callLlmJson: async () => {
        calls += 1;
        throw new Error("unexpected call");
      },
    });

    assert.equal(calls, 0);
    assert.equal(result.source, "analysis");
    assert.deepEqual(result.roadmap, {
      month1: [],
      month2: [],
      month3: [],
    });
  });

  it("falls back instead of failing when the roadmap model request fails", async () => {
    process.env.GROQ_API_KEY = "test-roadmap-key";

    const result = await generateRoadmapPlan({
      targetRole: "Frontend Developer",
      missingSkills: [{ skill: "TypeScript", severity: "High" }],
      _callLlmJson: async () => ({ ok: false, error: "temporary failure" }),
    });

    assert.equal(result.source, "rules");
    assert.ok(result.roadmap.month2.length > 0);
  });

  it("controller generateRoadmap uses resumeText + targetRole + JD via LLM when missingSkills is omitted", async () => {
    const axios = require("axios");

    mock.method(User, "findById", () => ({
      select: async () => ({
        resumeText: "Built React dashboards and REST APIs with Express.",
        resumeSkills: ["React", "Express"],
        targetRole: "Frontend Developer",
        targetRoleSkills: [],
        targetRoleSkillsSource: "",
      }),
    }));

    process.env.GROQ_API_KEY = "gsk_test_roadmap";
    let calls = 0;

    mock.method(axios, "post", async () => {
      calls += 1;
      if (calls === 1) {
        return {
          data: {
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    requiredSkills: [
                      { skill: "React", importance: "High", source: "target_role" },
                      {
                        skill: "TypeScript",
                        importance: "High",
                        source: "job_description",
                      },
                    ],
                    matchedSkills: [
                      {
                        requiredSkill: "React",
                        resumeEvidence: "Built React dashboards",
                      },
                    ],
                    missingSkills: [
                      {
                        skill: "TypeScript",
                        severity: "High",
                        reason: "Explicitly required by the job description.",
                        source: "job_description",
                      },
                    ],
                    predictedRoles: [],
                    summary: "Strong React background; missing TypeScript.",
                  }),
                },
              },
            ],
          },
        };
      }
      return {
        data: {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  month1: ["Learn TypeScript types and interfaces"],
                  month2: ["Convert React components to TypeScript"],
                  month3: ["Ship typed React project and practice interviews"],
                }),
              },
            },
          ],
        },
      };
    });

    const out = { status: null, body: null };
    const req = {
      user: { id: "user-1" },
      body: {
        targetRole: "Frontend Developer",
        jobDescription: "Seeking Frontend Developer with React and TypeScript.",
      },
    };
    const res = {
      status(code) {
        out.status = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };

    await generateRoadmap(req, res);

    assert.equal(out.status, 200);
    assert.equal(out.body.success, true);
    assert.deepEqual(out.body.data.missingSkillNames, ["TypeScript"]);
    assert.equal(out.body.data.requiredSkillsSource, "ai");
    assert.equal(
      out.body.data.roadmap.month1[0],
      "Learn TypeScript types and interfaces"
    );
  });
});
