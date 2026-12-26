const { describe, it, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const {
  getSttConfig,
  transcribeAudioWithWhisper,
} = require("../llm/groqClient");
const { TRANSCRIPT_CLEANUP_SCHEMA } = require("../constants/aiSchemas");
const {
  buildWhisperPrompt,
  cleanupTranscriptWithLLM,
  transcribeInterviewAudio,
  cleanupInterviewTranscript,
} = require("../services/speechService");
const User = require("../models/User");

function mockRes() {
  const out = { status: null, body: null };
  return {
    out,
    status(code) {
      out.status = code;
      return this;
    },
    json(payload) {
      out.body = payload;
      return this;
    },
  };
}

describe("TRANSCRIPT_CLEANUP_SCHEMA", () => {
  it("satisfies Groq strict json_schema rules", () => {
    assert.equal(TRANSCRIPT_CLEANUP_SCHEMA.additionalProperties, false);
    assert.deepEqual(TRANSCRIPT_CLEANUP_SCHEMA.required, [
      "cleanedTranscript",
      "editsApplied",
    ]);
  });
});

describe("transcribeAudioWithWhisper & getSttConfig", () => {
  const savedEnv = {};

  beforeEach(() => {
    for (const key of [
      "GROQ_API_KEY",
      "OPENAI_API_KEY",
      "GROQ_STT_MODEL",
      "GROQ_STT_FALLBACK_MODEL",
    ]) {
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

  it("defaults to whisper-large-v3 primary and whisper-large-v3-turbo fallback", () => {
    process.env.GROQ_API_KEY = "gsk_test_stt";
    const cfg = getSttConfig();
    assert.equal(cfg.provider, "groq");
    assert.equal(cfg.model, "whisper-large-v3");
    assert.equal(cfg.fallbackModel, "whisper-large-v3-turbo");
  });

  it("falls back from whisper-large-v3 to whisper-large-v3-turbo on 429", async () => {
    process.env.GROQ_API_KEY = "gsk_test_stt";
    const seenModels = [];

    const httpPost = async (_url, formData) => {
      const model = formData.get("model");
      seenModels.push(model);
      if (model === "whisper-large-v3") {
        const err = new Error("Rate limited");
        err.response = { status: 429 };
        throw err;
      }
      return {
        data: {
          text: "I used PostgreSQL and React hooks for state management.",
          duration: 6.4,
          language: "en",
        },
      };
    };

    const res = await transcribeAudioWithWhisper({
      buffer: Buffer.from("fake-audio-bytes"),
      filename: "answer.webm",
      mimeType: "audio/webm",
      prompt: "Backend Developer: PostgreSQL, React",
      httpPost,
    });

    assert.equal(res.ok, true);
    assert.deepEqual(seenModels, ["whisper-large-v3", "whisper-large-v3-turbo"]);
    assert.equal(res.model, "whisper-large-v3-turbo");
    assert.equal(res.durationSeconds, 6.4);
  });

  it("prefers whisper-large-v3-turbo first when preferFast is true for realtime chunks", async () => {
    process.env.GROQ_API_KEY = "gsk_test_stt";
    const seenModels = [];

    const res = await transcribeAudioWithWhisper({
      buffer: Buffer.from("fake-audio-bytes"),
      filename: "segment.webm",
      mimeType: "audio/webm",
      preferFast: true,
      httpPost: async (_url, formData) => {
        const model = formData.get("model");
        seenModels.push(model);
        return {
          data: {
            text: "First chunk of my answer.",
            duration: 3.1,
            language: "en",
          },
        };
      },
    });

    assert.equal(res.ok, true);
    assert.deepEqual(seenModels, ["whisper-large-v3-turbo"]);
    assert.equal(res.model, "whisper-large-v3-turbo");
  });
});

describe("speechService Wispr-style cleanup & handler", () => {
  const savedEnv = {};

  beforeEach(() => {
    for (const key of ["GROQ_API_KEY", "OPENAI_API_KEY", "GROQ_CLEANUP_MODEL"]) {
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

  it("builds a concise Whisper context prompt from role, skills, and question", () => {
    const prompt = buildWhisperPrompt({
      role: "Full Stack Developer",
      roleSkills: ["React", "PostgreSQL", "Docker"],
      question: "How do you manage state?",
    });
    assert.match(prompt, /Full Stack Developer/);
    assert.match(prompt, /React, PostgreSQL, Docker/);
    assert.match(prompt, /How do you manage state\?/);
  });

  it("rejects hallucinated/expanded cleanup output and preserves raw transcript", async () => {
    process.env.GROQ_API_KEY = "gsk_test_cleanup";
    const raw = "I used react and post gres.";

    const result = await cleanupTranscriptWithLLM({
      rawTranscript: raw,
      role: "Full Stack Developer",
      _callLlmJson: async () => ({
        ok: true,
        model: "openai/gpt-oss-20b",
        data: {
          cleanedTranscript:
            "I used React and PostgreSQL at Google for five years where I scaled microservices to ten million daily active users and reduced latency by eighty percent.",
          editsApplied: true,
        },
      }),
    });

    assert.equal(result.cleanedTranscript, raw);
    assert.equal(result.editsApplied, false);
  });

  it("accepts faithful technical spelling & punctuation cleanup", async () => {
    process.env.GROQ_API_KEY = "gsk_test_cleanup";
    const raw = "um i used react use effect and post gres for caching";

    const result = await cleanupTranscriptWithLLM({
      rawTranscript: raw,
      role: "Full Stack Developer",
      roleSkills: ["React", "PostgreSQL"],
      _callLlmJson: async (req) => {
        assert.equal(req.model, "openai/gpt-oss-20b");
        return {
          ok: true,
          model: "openai/gpt-oss-20b",
          data: {
            cleanedTranscript:
              "I used React useEffect and PostgreSQL for caching.",
            editsApplied: true,
          },
        };
      },
    });

    assert.equal(
      result.cleanedTranscript,
      "I used React useEffect and PostgreSQL for caching."
    );
    assert.equal(result.editsApplied, true);
  });

  it("returns 503 STT_NOT_CONFIGURED when no STT key is set", async () => {
    const req = {
      file: {
        buffer: Buffer.from("audio"),
        originalname: "a.webm",
        mimetype: "audio/webm",
      },
      body: {},
      user: { id: "u1" },
    };
    const res = mockRes();

    await transcribeInterviewAudio(req, res);
    assert.equal(res.out.status, 503);
    assert.equal(res.out.body.code, "STT_NOT_CONFIGURED");
  });

  it("returns 400 when audio file is missing", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    const req = { body: {}, user: { id: "u1" } };
    const res = mockRes();
    await transcribeInterviewAudio(req, res);
    assert.equal(res.out.status, 400);
  });

  it("cleanupInterviewTranscript returns 400 when transcript is missing and cleans when present", async () => {
    const emptyRes = mockRes();
    await cleanupInterviewTranscript({ body: {}, user: { id: "u1" } }, emptyRes);
    assert.equal(emptyRes.out.status, 400);

    mock.method(User, "findById", () => ({
      select: () => ({
        lean: async () => ({
          targetRole: "Backend Developer",
          targetRoleSkills: ["PostgreSQL", "Node.js"],
        }),
      }),
    }));

    const okRes = mockRes();
    await cleanupInterviewTranscript(
      {
        body: { transcript: "I built REST APIs with Node.js." },
        user: { id: "u1" },
      },
      okRes
    );
    assert.equal(okRes.out.status, 200);
    assert.equal(okRes.out.body.data.transcript, "I built REST APIs with Node.js.");
  });
});
