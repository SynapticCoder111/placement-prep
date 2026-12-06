import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import axios from "axios";
import { API_BASE_URL, getErrorMessage } from "../api";
import { INTERVIEW_SCORE_MAX } from "../constants/score";
import { clampScore } from "../lib/format";
import { Skeleton } from "./ui";
import InterviewScoreChart from "./dashboard/DashboardCharts";

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

function getSpeechRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = String(Math.floor(safe / 60)).padStart(2, "0");
  const seconds = String(safe % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function speechErrorMessage(code) {
  const messages = {
    "not-allowed":
      "Microphone access was denied. Allow microphone permissions in your browser and try again.",
    "service-not-allowed":
      "Speech recognition is blocked by your browser settings. Try Chrome, Edge, or Safari.",
    "audio-capture":
      "No microphone was found. Check that a microphone is connected and try again.",
    network:
      "Speech recognition needs a network connection. Check your connection and try again.",
    "no-speech":
      "I couldn't hear anything. Move a little closer to the microphone and try again.",
    "language-not-supported":
      "Voice recognition does not support the selected language in this browser.",
  };

  return messages[code] || "Voice input stopped unexpectedly. Please try again.";
}

export default function MockInterview({
  onEvaluated,
  stats = {},
  role: targetRole = "",
}) {
  const [question, setQuestion] = useState(null);
  const [questionLoading, setQuestionLoading] = useState(true);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [speechSupported] = useState(() => Boolean(getSpeechRecognition()));

  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);
  const finalAnswerRef = useRef("");
  const interimRef = useRef("");
  const isRecordingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopVoiceInput = useCallback(() => {
    const recognition = recognitionRef.current;
    const hadSession = Boolean(recognition);
    const pendingInterim = interimRef.current.trim();

    if (pendingInterim) {
      finalAnswerRef.current = [finalAnswerRef.current, pendingInterim]
        .filter(Boolean)
        .join(" ");
    }

    // Null the ref before aborting so late recognition callbacks are ignored.
    recognitionRef.current = null;
    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // The recognizer may already have stopped.
      }
    }

    interimRef.current = "";
    isRecordingRef.current = false;
    setIsRecording(false);
    setInterimTranscript("");
    clearTimer();

    if (hadSession) {
      setAnswer(finalAnswerRef.current.trim());
    }
  }, [clearTimer]);

  const fetchQuestion = useCallback(
    async (excludeId = "") => {
      const token = localStorage.getItem("token");

      stopVoiceInput();
      setElapsedSeconds(0);
      setInterimTranscript("");
      setVoiceError("");

      if (!token) {
        setQuestion(null);
        setQuestionLoading(false);
        setError("You are not logged in. Please log in again.");
        return;
      }

      const storedUser = readStoredUser();
      const requestedRole = targetRole || storedUser?.targetRole || "";
      const params = new URLSearchParams();

      if (requestedRole) params.set("role", requestedRole);
      if (excludeId) params.set("excludeId", excludeId);

      const query = params.toString();

      setQuestionLoading(true);
      setError("");
      setFeedback(null);
      setAnswer("");

      try {
        const { data } = await axios.get(
          `${API_BASE_URL}/ai/question${query ? `?${query}` : ""}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const next = data?.data ?? null;

        if (!next?.question) {
          throw new Error("The server did not return an interview question.");
        }

        setQuestion(next);
      } catch (err) {
        setQuestion(null);
        setError(
          err?.response?.status === 401
            ? "Your session has expired. Please log in again."
            : getErrorMessage(err, "Could not load an interview question.")
        );
      } finally {
        setQuestionLoading(false);
      }
    },
    [stopVoiceInput, targetRole]
  );

  useEffect(() => {
    // Defer so the mount effect does not synchronously trigger state updates.
    const timer = setTimeout(() => fetchQuestion(), 0);
    return () => clearTimeout(timer);
  }, [fetchQuestion]);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;

      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // Ignore cleanup errors.
        }
      }

      clearTimer();
    };
  }, [clearTimer]);

  function startVoiceInput() {
    if (isRecordingRef.current) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognition = getSpeechRecognition();

    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Try Chrome, Edge, or Safari."
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    finalAnswerRef.current = answer.trim();
    interimRef.current = "";
    setVoiceError("");
    setError("");
    setFeedback(null);
    setInterimTranscript("");
    setElapsedSeconds(0);

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;

      let finalChunk = "";
      let interimChunk = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";

        if (result?.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          interimChunk += transcript;
        }
      }

      if (finalChunk.trim()) {
        finalAnswerRef.current = [finalAnswerRef.current, finalChunk.trim()]
          .filter(Boolean)
          .join(" ");
      }

      interimRef.current = interimChunk;
      setInterimTranscript(interimChunk.trim());
      setAnswer(
        [finalAnswerRef.current, interimChunk.trim()].filter(Boolean).join(" ")
      );
    };

    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      if (event.error === "aborted") return;

      setVoiceError(speechErrorMessage(event.error));

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture" ||
        event.error === "network"
      ) {
        stopVoiceInput();
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;

      const pendingInterim = interimRef.current.trim();

      if (pendingInterim) {
        finalAnswerRef.current = [finalAnswerRef.current, pendingInterim]
          .filter(Boolean)
          .join(" ");
      }

      recognitionRef.current = null;
      interimRef.current = "";
      isRecordingRef.current = false;
      setIsRecording(false);
      setInterimTranscript("");
      setAnswer(finalAnswerRef.current.trim());
      clearTimer();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      isRecordingRef.current = true;
      setIsRecording(true);
      startedAtRef.current = Date.now();
      setElapsedSeconds(0);

      timerRef.current = setInterval(() => {
        const next = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsedSeconds((current) => (current === next ? current : next));
      }, 250);
    } catch {
      recognitionRef.current = null;
      isRecordingRef.current = false;
      setIsRecording(false);
      clearTimer();
      setVoiceError("Could not start the microphone. Check your browser permissions.");
    }
  }

  function toggleVoiceInput() {
    if (isRecordingRef.current) {
      stopVoiceInput();
    } else {
      startVoiceInput();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!question?.question) {
      setError("Wait for a question to load first.");
      return;
    }

    if (isRecordingRef.current) {
      setError("Stop the recording before requesting feedback.");
      return;
    }

    if (!answer.trim()) {
      setError("Write or record an answer before requesting feedback.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setFeedback(null);
      setError("You are not logged in. Please log in again.");
      return;
    }

    const storedUser = readStoredUser();
    const interviewRole =
      question.role || targetRole || storedUser?.targetRole || "";

    setLoading(true);
    setError("");
    setVoiceError("");

    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/ai/evaluate`,
        { question: question.question, answer: answer.trim(), role: interviewRole },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFeedback({ ...(data?.data || {}), mock: Boolean(data?.mock) });
      onEvaluated?.(data?.data || null);
    } catch (err) {
      setFeedback(null);
      setError(
        err?.response?.status === 401
          ? "Your session has expired. Please log in again."
          : getErrorMessage(err, "Could not get feedback.")
      );
    } finally {
      setLoading(false);
    }
  }

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const canUseVoice =
    speechSupported && !questionLoading && !loading && Boolean(question);
  const interviewScoreMax =
    Number(stats?.scoreMax) > 0 ? Number(stats.scoreMax) : INTERVIEW_SCORE_MAX;
  const feedbackScoreMax =
    Number(feedback?.scoreMax) > 0
      ? Number(feedback.scoreMax)
      : interviewScoreMax;
  const feedbackScore = feedback
    ? clampScore(feedback.score, feedbackScoreMax)
    : 0;
  const feedbackPercent =
    feedbackScoreMax > 0 ? (feedbackScore / feedbackScoreMax) * 100 : 0;
  const interviewScores = Array.isArray(stats?.interviewScores)
    ? stats.interviewScores
    : [];
  const interviewCount = Number(stats?.interviewCount) || 0;
  const averageInterviewScore = clampScore(
    stats?.averageInterviewScore,
    interviewScoreMax
  );

  return (
    <section className="panel p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="caption">Practice</p>
          <h2 className="h2 mt-1">Mock interview</h2>
          <p className="mt-1 small-text">
            Answer by voice or text, then get a score, feedback, and topics to
            review.
          </p>
        </div>
        <p className="small-text">
          {speechSupported ? "Voice input ready" : "Voice input unavailable"}
        </p>
      </header>

      <div className="panel-2 mt-5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="caption">Score history</p>
            <p className="mt-1 small-text">
              {interviewCount > 0
                ? `${interviewCount} completed answer${interviewCount === 1 ? "" : "s"}`
                : "No completed interviews yet"}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="caption">Average</p>
            <p className="mt-1 text-2xl font-semibold">
              {interviewCount > 0 ? averageInterviewScore : "—"}
              {interviewCount > 0 && (
                <span className="small-text"> / {interviewScoreMax}</span>
              )}
            </p>
          </div>
        </div>
        <div className="mt-3">
          <InterviewScoreChart
            scores={interviewScores}
            scoreMax={interviewScoreMax}
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="panel-2 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="caption">Question</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 small-text">
              {question?.role && <span>{question.role}</span>}
              {question?.type && <span>{question.type}</span>}
            </div>
          </div>

          {questionLoading ? (
            <QuestionSkeleton />
          ) : question ? (
            <p className="mt-2 body-text font-medium">{question.question}</p>
          ) : (
            <p className="mt-2 text-sm text-danger">
              No question loaded. Use “Next question” to try again.
            </p>
          )}
        </div>

        <div className="panel-2 mt-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={!canUseVoice}
                className={`btn ${isRecording ? "btn-danger" : "btn-primary"}`}
              >
                {isRecording ? "Stop recording" : "Start recording"}
              </button>

              <div className="flex items-baseline gap-2">
                <span className="tabular text-lg font-semibold">
                  {formatDuration(elapsedSeconds)}
                </span>
                <span className="small-text">
                  {isRecording ? "Listening..." : "Voice timer"}
                </span>
              </div>
            </div>

            <span className="small-text">
              {speechSupported
                ? "Speech-to-text ready"
                : "Try Chrome, Edge, or Safari"}
            </span>
          </div>

          <AnimatePresence initial={false}>
            {isRecording && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <p className="mt-2 small-text">
                  Speak naturally. Your words appear in the answer box below.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {interimTranscript && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="accent-rule mt-3 text-sm italic text-muted"
              >
                “{interimTranscript}”
              </motion.p>
            )}
          </AnimatePresence>

          {voiceError && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {voiceError}
            </p>
          )}

          {!speechSupported && (
            <p className="mt-3 small-text">
              Voice input uses the Web Speech API. You can still type your answer
              below.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <label htmlFor="interview-answer" className="label">
            Your answer
          </label>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
            {isRecording ? "Voice transcript" : "Text or voice"}
          </span>
        </div>
        <textarea
          id="interview-answer"
          rows={8}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          readOnly={isRecording}
          disabled={questionLoading || loading || !question}
          placeholder={
            isRecording
              ? "Listening... speak your answer."
              : "Use STAR: situation, task, action, result. Include numbers where you can."
          }
          className="input"
        />
        <div className="mt-1 flex justify-between gap-3 small-text">
          <span>
            {isRecording
              ? "Recording in progress — stop to edit your answer."
              : "Longer, specific answers score better."}
          </span>
          <span>{wordCount} words</span>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            disabled={loading || questionLoading || !question || isRecording}
            className="btn btn-primary flex-1"
          >
            {loading ? "Evaluating..." : "Get feedback"}
          </button>

          <button
            type="button"
            onClick={() => fetchQuestion(question?.id)}
            disabled={questionLoading || loading}
            className="btn btn-secondary flex-1"
          >
            {questionLoading ? "Loading question..." : "Next question"}
          </button>
        </div>
      </form>

      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${question?.id || "question"}-${feedbackScore}-${feedback.mock ? "mock" : "live"}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className="panel-2 mt-5 p-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-app pb-4">
              <div>
                <p className="caption">Score</p>
                <p className="mt-1 text-4xl font-semibold">
                  {feedbackScore}
                  <span className="small-text"> / {feedbackScoreMax}</span>
                </p>
              </div>
              <div className="flex-1 sm:min-w-[12rem]">
                <div className="progress-track">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${feedbackPercent}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                {feedback.mock && (
                  <p className="mt-2 small-text">Mock feedback</p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <FeedbackList title="Strengths" items={feedback.strengths} />
              <FeedbackList title="Improvements" items={feedback.improvements} />
              <FeedbackList
                title="Recommended topics"
                items={feedback.recommendedTopics}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function QuestionSkeleton() {
  return (
    <div className="mt-3 space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-3/5" />
    </div>
  );
}

function FeedbackList({ title, items = [] }) {
  const list = Array.isArray(items) ? items : [];

  if (!list.length) return null;

  return (
    <div>
      <p className="caption">{title}</p>
      <ul className="list-dash mt-2 space-y-1.5">
        {list.map((item, index) => (
          <li key={`${title}-${index}`} className="text-sm leading-6">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
