const axios = require("axios");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_GROQ_FALLBACK_MODEL = "openai/gpt-oss-20b";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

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
 * Calls the configured LLM (Groq primary with automatic fallback) and returns
 * parsed JSON along with provider/model metadata.
 */
async function callLlmJson({
  messages,
  schemaName,
  schema,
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

  const attempts = [
    {
      provider: config.provider,
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      model: config.model,
    },
  ];

  if (config.fallbackModel && config.fallbackModel !== config.model) {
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

module.exports = {
  GROQ_URL,
  OPENAI_URL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_GROQ_FALLBACK_MODEL,
  getLlmConfig,
  supportsStrictJsonSchema,
  parseJsonContent,
  callLlmJson,
};
