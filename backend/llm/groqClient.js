const axios = require("axios");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_AUDIO_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_AUDIO_URL = "https://api.openai.com/v1/audio/transcriptions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_GROQ_FALLBACK_MODEL = "openai/gpt-oss-20b";
const DEFAULT_GROQ_STT_MODEL = "whisper-large-v3";
const DEFAULT_GROQ_STT_FALLBACK_MODEL = "whisper-large-v3-turbo";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_OPENAI_STT_MODEL = "whisper-1";

/**
 * Resolves the active LLM configuration from environment variables.
 *
 * Priority:
 * 1. GROQ_API_KEY (or OPENAI_API_KEY starting with "gsk_") -> Groq primary
 * 2. OPENAI_API_KEY starting with "sk-" -> OpenAI fallback/standalone
 */
function getLlmConfig() {
  const explicitGroqKey =
    typeof process.env.GROQ_API_KEY === "string"
      ? process.env.GROQ_API_KEY.trim()
      : "";
  const openaiEnvKey =
    typeof process.env.OPENAI_API_KEY === "string"
      ? process.env.OPENAI_API_KEY.trim()
      : "";

  const groqKey =
    explicitGroqKey || (openaiEnvKey.startsWith("gsk_") ? openaiEnvKey : "");
  const openaiSkKey = openaiEnvKey.startsWith("sk-") ? openaiEnvKey : "";

  const primaryGroqModel =
    (process.env.GROQ_MODEL || "").trim() || DEFAULT_GROQ_MODEL;
  const fallbackGroqModel =
    (process.env.GROQ_FALLBACK_MODEL || "").trim() ||
    DEFAULT_GROQ_FALLBACK_MODEL;
  const openaiModel =
    (process.env.OPENAI_MODEL || "").trim() || DEFAULT_OPENAI_MODEL;

  const openaiFallback = openaiSkKey
    ? {
        provider: "openai",
        apiKey: openaiSkKey,
        endpoint: OPENAI_URL,
        model: openaiModel,
      }
    : null;

  if (groqKey) {
    return {
      provider: "groq",
      apiKey: groqKey,
      endpoint: GROQ_URL,
      model: primaryGroqModel,
      fallbackModel: fallbackGroqModel,
      openaiFallback,
    };
  }

  if (openaiFallback) {
    return {
      provider: "openai",
      apiKey: openaiFallback.apiKey,
      endpoint: openaiFallback.endpoint,
      model: openaiFallback.model,
      fallbackModel: null,
      openaiFallback: null,
    };
  }

  return {
    provider: null,
    apiKey: "",
    endpoint: "",
    model: "",
    fallbackModel: null,
    openaiFallback: null,
  };
}

function supportsStrictJsonSchema(model) {
  return /(gpt-oss|qwen)/i.test(String(model || ""));
}

function supportsReasoningEffort(provider, model) {
  return provider === "groq" && /gpt-oss/i.test(String(model || ""));
}

function parseJsonContent(content) {
  if (content && typeof content === "object") {
    return content;
  }
  if (typeof content !== "string" || !content.trim()) {
    return null;
  }

  const trimmed = content.trim();
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    // Strip markdown code fences if a fallback model wraps JSON in ```json ... ```
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      // Fall through to brace extraction
    }
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(trimmed.slice(start, end + 1));
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  return null;
}

function isRetryableFailure(err) {
  const status = err?.response?.status;
  if (status === 429) return true;
  if (typeof status === "number" && status >= 500 && status < 600) return true;
  if (err?.code === "ECONNABORTED" || err?.code === "ETIMEDOUT") return true;
  if (/timeout/i.test(String(err?.message || ""))) return true;
  return false;
}

function buildPayload({
  provider,
  model,
  messages,
  schemaName,
  schema,
  maxTokens,
  temperature,
  reasoningEffort,
}) {
  const useStrictSchema = Boolean(schema) && supportsStrictJsonSchema(model);
  const responseFormat = useStrictSchema
    ? {
        type: "json_schema",
        json_schema: {
          name: schemaName || "structured_output",
          strict: true,
          schema,
        },
      }
    : { type: "json_object" };

  const payload = {
    model,
    temperature,
    max_tokens: maxTokens,
    response_format: responseFormat,
    messages,
  };

  if (reasoningEffort && supportsReasoningEffort(provider, model)) {
    payload.reasoning_effort = reasoningEffort;
  }

  return payload;
}

async function executeSingleAttempt({
  attempt,
  messages,
  schemaName,
  schema,
  maxTokens,
  temperature,
  reasoningEffort,
  timeoutMs,
  httpPost,
}) {
  const payload = buildPayload({
    provider: attempt.provider,
    model: attempt.model,
    messages,
    schemaName,
    schema,
    maxTokens,
    temperature,
    reasoningEffort,
  });

  try {
    const response = await httpPost(attempt.endpoint, payload, {
      headers: {
        Authorization: `Bearer ${attempt.apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: timeoutMs,
    });

    const content = response?.data?.choices?.[0]?.message?.content;
    const parsed = parseJsonContent(content);

    if (!parsed) {
      return {
        ok: false,
        retryable: true,
        status: null,
        error: `Model ${attempt.model} returned invalid or unparseable JSON.`,
      };
    }

    return {
      ok: true,
      data: parsed,
      model: attempt.model,
      provider: attempt.provider,
    };
  } catch (err) {
    const status = err?.response?.status ?? null;
    const message = status
      ? `HTTP ${status}`
      : err?.code || err?.message || "Unknown LLM request error";

    return {
      ok: false,
      retryable: isRetryableFailure(err),
      status,
      error: message,
    };
  }
}

/**
 * Resolves the active Speech-to-Text (Whisper) configuration.
 * Prefers Groq's free-tier Whisper models (whisper-large-v3 primary,
 * whisper-large-v3-turbo fallback), with OpenAI whisper-1 if only OpenAI is configured.
 */
function getSttConfig() {
  const explicitGroqKey =
    typeof process.env.GROQ_API_KEY === "string"
      ? process.env.GROQ_API_KEY.trim()
      : "";
  const openaiEnvKey =
    typeof process.env.OPENAI_API_KEY === "string"
      ? process.env.OPENAI_API_KEY.trim()
      : "";

  const groqKey =
    explicitGroqKey || (openaiEnvKey.startsWith("gsk_") ? openaiEnvKey : "");
  const openaiSkKey = openaiEnvKey.startsWith("sk-") ? openaiEnvKey : "";

  const primarySttModel =
    (process.env.GROQ_STT_MODEL || "").trim() || DEFAULT_GROQ_STT_MODEL;
  const fallbackSttModel =
    (process.env.GROQ_STT_FALLBACK_MODEL || "").trim() ||
    DEFAULT_GROQ_STT_FALLBACK_MODEL;

  const openaiFallback = openaiSkKey
    ? {
        provider: "openai",
        apiKey: openaiSkKey,
        endpoint: OPENAI_AUDIO_URL,
        model: DEFAULT_OPENAI_STT_MODEL,
      }
    : null;

  if (groqKey) {
    return {
      provider: "groq",
      apiKey: groqKey,
      endpoint: GROQ_AUDIO_URL,
      model: primarySttModel,
      fallbackModel: fallbackSttModel,
      openaiFallback,
    };
  }

  if (openaiFallback) {
    return {
      provider: "openai",
      apiKey: openaiFallback.apiKey,
      endpoint: openaiFallback.endpoint,
      model: openaiFallback.model,
      fallbackModel: null,
      openaiFallback: null,
    };
  }

  return {
    provider: null,
    apiKey: "",
    endpoint: "",
    model: "",
    fallbackModel: null,
    openaiFallback: null,
  };
}

/**
 * Calls the configured LLM (Groq primary with automatic fallback) and returns
 * parsed JSON along with provider/model metadata.
 */
async function callLlmJson({
  messages,
  schemaName,
  schema,
  model: modelOverride = "",
  maxTokens = 1400,
  temperature = 0,
  reasoningEffort = "low",
  timeoutMs = 30000,
  httpPost = axios.post,
}) {
  const config = getLlmConfig();

  if (!config.apiKey || !config.provider) {
    return {
      ok: false,
      data: null,
      model: null,
      provider: null,
      error: "No LLM API key configured.",
    };
  }

  const primaryModel =
    typeof modelOverride === "string" && modelOverride.trim()
      ? modelOverride.trim()
      : config.model;

  const attempts = [
    {
      provider: config.provider,
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      model: primaryModel,
    },
  ];

  if (config.fallbackModel && config.fallbackModel !== primaryModel) {
    attempts.push({
      provider: config.provider,
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      model: config.fallbackModel,
    });
  }

  if (config.openaiFallback) {
    attempts.push(config.openaiFallback);
  }

  let lastResult = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    const result = await executeSingleAttempt({
      attempt,
      messages,
      schemaName,
      schema,
      maxTokens,
      temperature,
      reasoningEffort,
      timeoutMs,
      httpPost,
    });

    if (result.ok) {
      return {
        ok: true,
        data: result.data,
        model: result.model,
        provider: result.provider,
      };
    }

    lastResult = result;

    // Only automatically retry on 429, 5xx, timeout, or invalid JSON.
    // Auth errors (401/403) on the same provider shouldn't hammer the fallback model,
    // though an OpenAI fallback with a separate key can still be tried if present.
    if (!result.retryable) {
      const hasDifferentProviderNext =
        i + 1 < attempts.length && attempts[i + 1].provider !== attempt.provider;
      if (!hasDifferentProviderNext) {
        break;
      }
      // Skip remaining same-provider models and jump to the next provider.
      while (
        i + 1 < attempts.length &&
        attempts[i + 1].provider === attempt.provider
      ) {
        i += 1;
      }
    }
  }

  return {
    ok: false,
    data: null,
    model: null,
    provider: null,
    error: lastResult?.error || "LLM request failed.",
    status: lastResult?.status ?? null,
  };
}

function buildAudioFormData({
  buffer,
  filename = "answer.webm",
  mimeType = "audio/webm",
  model,
  prompt = "",
  language = "en",
}) {
  const formData = new FormData();
  const safeType =
    typeof mimeType === "string" && mimeType.trim()
      ? mimeType.split(";")[0].trim()
      : "audio/webm";
  const blob = new Blob([buffer], { type: safeType });

  formData.append("file", blob, filename || "answer.webm");
  formData.append("model", model);
  formData.append("temperature", "0");
  formData.append("response_format", "verbose_json");

  if (typeof language === "string" && language.trim()) {
    formData.append("language", language.trim());
  }

  if (typeof prompt === "string" && prompt.trim()) {
    formData.append("prompt", prompt.trim().slice(0, 800));
  }

  return formData;
}

/**
 * Transcribes an audio clip via Groq's Whisper API (whisper-large-v3 primary,
 * whisper-large-v3-turbo fallback) with optional context prompt conditioning.
 */
async function transcribeAudioWithWhisper({
  buffer,
  filename = "answer.webm",
  mimeType = "audio/webm",
  prompt = "",
  language = "en",
  preferFast = false,
  timeoutMs = 45000,
  httpPost = axios.post,
}) {
  const config = getSttConfig();

  if (!config.apiKey || !config.provider) {
    return {
      ok: false,
      text: "",
      model: null,
      provider: null,
      durationSeconds: null,
      error: "No STT API key configured.",
    };
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return {
      ok: false,
      text: "",
      model: null,
      provider: null,
      durationSeconds: null,
      error: "Audio buffer is empty.",
    };
  }

  const primaryModel =
    preferFast && config.provider === "groq" && config.fallbackModel
      ? config.fallbackModel
      : config.model;
  const secondaryModel =
    preferFast && config.provider === "groq" && config.fallbackModel
      ? config.model
      : config.fallbackModel;

  const attempts = [
    {
      provider: config.provider,
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      model: primaryModel,
    },
  ];

  if (secondaryModel && secondaryModel !== primaryModel) {
    attempts.push({
      provider: config.provider,
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      model: secondaryModel,
    });
  }

  if (config.openaiFallback) {
    attempts.push(config.openaiFallback);
  }

  let lastError = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    const formData = buildAudioFormData({
      buffer,
      filename,
      mimeType,
      model: attempt.model,
      prompt,
      language,
    });

    try {
      const response = await httpPost(attempt.endpoint, formData, {
        headers: {
          Authorization: `Bearer ${attempt.apiKey}`,
        },
        timeout: timeoutMs,
      });

      const rawText =
        typeof response?.data?.text === "string"
          ? response.data.text.trim()
          : "";
      const duration = Number(response?.data?.duration);

      return {
        ok: true,
        text: rawText,
        model: attempt.model,
        provider: attempt.provider,
        durationSeconds: Number.isFinite(duration) ? duration : null,
        language:
          typeof response?.data?.language === "string"
            ? response.data.language
            : language,
      };
    } catch (err) {
      const status = err?.response?.status ?? null;
      const message = status
        ? `HTTP ${status}`
        : err?.code || err?.message || "Unknown STT request error";
      const retryable = isRetryableFailure(err);

      lastError = { error: message, status, retryable };

      if (!retryable) {
        const hasDifferentProviderNext =
          i + 1 < attempts.length &&
          attempts[i + 1].provider !== attempt.provider;
        if (!hasDifferentProviderNext) break;
        while (
          i + 1 < attempts.length &&
          attempts[i + 1].provider === attempt.provider
        ) {
          i += 1;
        }
      }
    }
  }

  return {
    ok: false,
    text: "",
    model: null,
    provider: null,
    durationSeconds: null,
    error: lastError?.error || "Speech-to-text request failed.",
    status: lastError?.status ?? null,
  };
}

module.exports = {
  GROQ_URL,
  GROQ_AUDIO_URL,
  OPENAI_URL,
  OPENAI_AUDIO_URL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_GROQ_FALLBACK_MODEL,
  DEFAULT_GROQ_STT_MODEL,
  DEFAULT_GROQ_STT_FALLBACK_MODEL,
  getLlmConfig,
  getSttConfig,
  supportsStrictJsonSchema,
  parseJsonContent,
  callLlmJson,
  transcribeAudioWithWhisper,
};
