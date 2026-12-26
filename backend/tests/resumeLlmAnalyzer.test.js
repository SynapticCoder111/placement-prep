const { describe, it, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const {
  GROQ_URL,
  getLlmConfig,
  callLlmJson,
} = require("../llm/groqClient");
const {
  normalizeForMatch,
  verifyEvidenceInText,
  extractResumeProfileWithLLM,
  analyzeResumeWithLLM,
  RESUME_PROFILE_SCHEMA,
  RESUME_ANALYSIS_SCHEMA,
} = require("../llm/resumeLlmAnalyzer");
const User = require("../models/User");
const { analyzeGap } = require("../controllers/gapController");

function assertStrictSchema(node, path = "root") {
  if (!node || typeof node !== "object") return;
  if (node.type === "object") {
    assert.equal(
      node.additionalProperties,
      false,
      `${path} must have additionalProperties: false`
    );
    const propKeys = Object.keys(node.properties || {});
    assert.deepEqual(
      [...(node.required || [])].sort(),
      [...propKeys].sort(),
      `${path} must list every property in required`
    );
    for (const key of propKeys) {
      assertStrictSchema(node.properties[key], `${path}.${key}`);
    }
  }
  if (node.type === "array" && node.items) {
    assertStrictSchema(node.items, `${path}[]`);
  }
}

describe("Strict JSON schemas", () => {
  it("satisfy Groq json_schema strict: true requirements", () => {
    assertStrictSchema(RESUME_PROFILE_SCHEMA, "RESUME_PROFILE_SCHEMA");
    assertStrictSchema(RESUME_ANALYSIS_SCHEMA, "RESUME_ANALYSIS_SCHEMA");
  });
});

describe("verifyEvidenceInText & normalizeForMatch", () => {
  it("normalizes whitespace, case, and smart quotes", () => {
    const raw = "  Built   “REST   APIs”\nwith   Node.js  ";
    assert.equal(normalizeForMatch(raw), 'built "rest apis" with node.js');
  });

  it("matches verbatim evidence quotes regardless of line breaks", () => {
    const resume = "Managed patient scheduling\nand EHR documentation for 40+ clinic visits daily.";
    assert.equal(
      verifyEvidenceInText(resume, "patient scheduling and EHR documentation", "EHR"),
      true
    );
  });

  it("enforces token boundaries for short tokens (<= 3 chars)", () => {
    const resume = "Built MongoDB schemas, React UI, CSS Grid layouts, and Node.js APIs.";
    assert.equal(verifyEvidenceInText(resume, "", "Go"), false);
    assert.equal(verifyEvidenceInText(resume, "", "R"), false);
    assert.equal(verifyEvidenceInText(resume, "", "C"), false);
    assert.equal(verifyEvidenceInText(resume, "", "JS"), false);

    const goResume = "Developed concurrent microservices in Go and Python.";
    assert.equal(verifyEvidenceInText(goResume, "", "Go"), true);
  });

  it("rejects fabricated evidence and absent skills", () => {
    const resume = "Frontend intern using React, HTML, and CSS.";
    assert.equal(
      verifyEvidenceInText(resume, "Deployed Kubernetes clusters on AWS", "Kubernetes"),
      false
    );
  });
});

describe("callLlmJson & Groq fallback", () => {
  const savedEnv = {};

  beforeEach(() => {
    for (const key of [
      "GROQ_API_KEY",
      "OPENAI_API_KEY",
      "GROQ_MODEL",
      "GROQ_FALLBACK_MODEL",
    ]) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("resolves GROQ_API_KEY and fallback gsk_ key in OPENAI_API_KEY", () => {
    process.env.OPENAI_API_KEY = "gsk_test_123";
    const cfg = getLlmConfig();
    assert.equal(cfg.provider, "groq");
    assert.equal(cfg.apiKey, "gsk_test_123");
    assert.equal(cfg.model, "openai/gpt-oss-120b");
    assert.equal(cfg.fallbackModel, "openai/gpt-oss-20b");
  });

  it("falls back from openai/gpt-oss-120b to openai/gpt-oss-20b on 429", async () => {
    process.env.GROQ_API_KEY = "gsk_primary";
    const calls = [];

    const httpPost = async (url, payload) => {
      calls.push({ url, payload });
      if (calls.length === 1) {
        const err = new Error("Rate limited");
        err.response = { status: 429 };
        throw err;
      }
      return {
        data: {
          choices: [{ message: { content: JSON.stringify({ ok: true, items: ["A"] }) } }],
        },
      };
    };

    const res = await callLlmJson({
      schemaName: "test_schema",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["ok", "items"],
        properties: {
          ok: { type: "boolean" },
          items: { type: "array", items: { type: "string" } },
        },
      },
      messages: [{ role: "user", content: "hi" }],
      httpPost,
    });

    assert.equal(res.ok, true);
    assert.equal(res.provider, "groq");
    assert.equal(res.model, "openai/gpt-oss-20b");
    assert.deepEqual(res.data, { ok: true, items: ["A"] });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, GROQ_URL);
    assert.equal(calls[0].payload.model, "openai/gpt-oss-120b");
    assert.equal(calls[0].payload.response_format.type, "json_schema");
    assert.equal(calls[0].payload.response_format.json_schema.strict, true);
    assert.equal(calls[0].payload.reasoning_effort, "low");
    assert.equal("reasoning_format" in calls[0].payload, false);
    assert.equal(calls[1].payload.model, "openai/gpt-oss-20b");
  });

  it("falls back on 5xx and invalid JSON", async () => {
    process.env.GROQ_API_KEY = "gsk_primary";
    let attempt = 0;

    const httpPost5xx = async () => {
      attempt += 1;
      if (attempt === 1) {
        const err = new Error("Server error");
        err.response = { status: 503 };
        throw err;
      }
      return {
        data: { choices: [{ message: { content: '{"skills":["SQL"]}' } }] },
      };
    };

    const res5xx = await callLlmJson({
      messages: [{ role: "user", content: "test" }],
      httpPost: httpPost5xx,
    });
    assert.equal(res5xx.ok, true);
    assert.equal(res5xx.model, "openai/gpt-oss-20b");

    attempt = 0;
    const httpPostBadJson = async () => {
      attempt += 1;
      return {
        data: {
          choices: [
            {
              message: {
                content: attempt === 1 ? "not valid json {" : '{"valid":true}',
              },
            },
          ],
        },
      };
    };

    const resBadJson = await callLlmJson({
      messages: [{ role: "user", content: "test" }],
      httpPost: httpPostBadJson,
    });
    assert.equal(resBadJson.ok, true);
    assert.equal(resBadJson.model, "openai/gpt-oss-20b");
    assert.deepEqual(resBadJson.data, { valid: true });
  });
});

describe("extractResumeProfileWithLLM anti-hallucination", () => {
  const savedKey = process.env.GROQ_API_KEY;

  beforeEach(() => {
    process.env.GROQ_API_KEY = "gsk_test_key";
  });

  afterEach(() => {
    if (savedKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = savedKey;
  });

  it("drops unverified skills and unverified predicted roles", async () => {
    const resumeText =
      "Registered Nurse with 3 years in ICU patient triage, medication administration, and EHR charting.";

    const mockCall = async () => ({
      ok: true,
      model: "openai/gpt-oss-120b",
      provider: "groq",
      data: {
        skills: [
          { skill: "Patient Triage", evidence: "ICU patient triage" },
          { skill: "EHR Charting", evidence: "EHR charting" },
          { skill: "Kubernetes", evidence: "Managed Kubernetes clusters" },
        ],
        predictedRoles: [
          {
            role: "ICU Nurse",
            fitLevel: "Strong",
            reason: "Direct ICU triage and charting background.",
            evidence: "3 years in ICU patient triage",
          },
          {
            role: "Cloud Architect",
            fitLevel: "Stretch",
            reason: "Fabricated role",
            evidence: "10 years designing AWS VPCs",
          },
        ],
        experienceSummary: "ICU nurse experienced in triage and EHR charting.",
      },
    });

    const profile = await extractResumeProfileWithLLM({
      resumeText,
      targetRole: "Nurse",
      _callLlmJson: mockCall,
    });

    assert.equal(profile.source, "ai");
    assert.deepEqual(profile.skills, ["Patient Triage", "EHR Charting"]);
    assert.equal(profile.predictedRoles.length, 1);
    assert.equal(profile.predictedRoles[0].role, "ICU Nurse");
  });
});

describe("analyzeResumeWithLLM", () => {
  it("anchors on both targetRole & JD, demotes unverified matches, and scores deterministically", async () => {
    const resumeText =
      "Developed frontend interfaces with React and JavaScript. Managed client communication and Agile sprints.";
    let capturedMessages = null;

    const mockCall = async ({ messages }) => {
      capturedMessages = messages;
      return {
        ok: true,
        model: "openai/gpt-oss-120b",
        provider: "groq",
        data: {
          requiredSkills: [
            { skill: "React", importance: "High", source: "target_role" },
            { skill: "TypeScript", importance: "High", source: "job_description" },
            { skill: "Docker", importance: "Medium", source: "job_description" },
            { skill: "Agile", importance: "Low", source: "target_role" },
          ],
          matchedSkills: [
            { requiredSkill: "React", resumeEvidence: "interfaces with React" },
            // Hallucinated match: not in resumeText or resumeSkills -> must demote!
            { requiredSkill: "Docker", resumeEvidence: "Built Docker containers" },
            { requiredSkill: "Agile", resumeEvidence: "Agile sprints" },
          ],
          missingSkills: [
            {
              skill: "TypeScript",
              severity: "High",
              reason: "Explicitly required in the job description.",
              source: "job_description",
            },
          ],
          predictedRoles: [
            {
              role: "Frontend Developer",
              fitLevel: "Strong",
              reason: "Built React and JavaScript interfaces.",
              evidence: "frontend interfaces with React and JavaScript",
            },
          ],
          summary: "Strong React foundation; missing TypeScript and Docker.",
        },
      };
    };

    const result = await analyzeResumeWithLLM({
      resumeText,
      resumeSkills: ["React", "JavaScript"],
      targetRole: "Frontend Developer",
      jobDescription: "Seeking Frontend engineer skilled in TypeScript and Docker.",
      _callLlmJson: mockCall,
    });

    assert.equal(result.ok, true);
    assert.equal(result.usedJobDescription, true);
    assert.equal(result.evidenceVerified, true);
    assert.match(capturedMessages[1].content, /targetRole: Frontend Developer/);
    assert.match(capturedMessages[1].content, /TypeScript and Docker/);

    // React (High=3) + Agile (Low=1) matched -> 2 of 4 skills = 50%
    // Weighted readiness: (3 + 1) / (3 + 3 + 2 + 1) = 4 / 9 = 44%
    assert.deepEqual(result.matched, ["React", "Agile"]);
    assert.deepEqual(result.missing, ["TypeScript", "Docker"]);
    assert.equal(result.matchPercentage, 50);
    assert.equal(result.readinessScore, 44);

    // Zero overlap between matched and missing
    const overlap = result.matched.filter((s) => result.missing.includes(s));
    assert.equal(overlap.length, 0);

    // Demoted Docker must appear in missingSkills
    const missingNames = result.missingSkills.map((m) => m.skill);
    assert.equal(missingNames.includes("Docker"), true);
    assert.equal(missingNames.includes("TypeScript"), true);

    // Roadmap planning is a separate, explicit user action.
    assert.equal(result.roadmap, undefined);
  });
});

describe("gapController.analyzeGap fallback & non-IT resume support", () => {
  const savedKeys = {};

  beforeEach(() => {
    for (const k of ["GROQ_API_KEY", "OPENAI_API_KEY"]) {
      savedKeys[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    mock.restoreAll();
    for (const [k, v] of Object.entries(savedKeys)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  function makeRes() {
    const out = { statusCode: null, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  }

  it("allows non-IT resumes with resumeText non-empty and resumeSkills empty when no LLM key is set", async () => {
    mock.method(User, "findById", () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        resumeText: "Experienced Elementary Teacher skilled in lesson planning and classroom management.",
        resumeSkills: [],
        skills: [],
        targetRole: "Teacher",
        targetRoleSkills: [],
        targetRoleSkillsSource: "",
        predictedRoles: [],
      }),
    }));
    mock.method(User, "updateOne", async () => ({ acknowledged: true }));

    const res = makeRes();
    await analyzeGap(
      { user: { id: "507f1f77bcf86cd799439011" }, body: { targetRole: "Teacher", jobDescription: "" } },
      res
    );

    assert.equal(res.out.statusCode, 200);
    assert.equal(res.out.body.success, true);
    assert.equal(res.out.body.data.targetRole, "Teacher");
    assert.equal(res.out.body.data.analysis.source, "rules");
    assert.ok(res.out.body.data.requiredSkills.includes("Lesson Planning"));
    assert.equal(res.out.body.data.evidenceVerified, false);
    assert.match(res.out.body.data.analysisId, /^analysis_[a-f0-9]{24}$/);
    assert.equal(res.out.body.data.jobDescription, "");
    assert.equal("roadmap" in res.out.body.data, false);
  });

  it("returns 400 when both resumeText and resumeSkills are empty", async () => {
    mock.method(User, "findById", () => ({
      select: async () => ({
        _id: "u2",
        resumeText: "",
        resumeSkills: [],
        skills: [],
        targetRole: "Teacher",
      }),
    }));

    const res = makeRes();
    await analyzeGap(
      { user: { id: "u2" }, body: { targetRole: "Teacher" } },
      res
    );

    assert.equal(res.out.statusCode, 400);
    assert.equal(res.out.body.success, false);
  });
});
