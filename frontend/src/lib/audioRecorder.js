const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

const SPEECH_LEVEL_THRESHOLD = 5;
const MIN_SEGMENT_MS = 2200;
const PAUSE_FLUSH_MS = 650;
const MAX_SEGMENT_MS = 7500;
const MIN_AUDIO_BYTES = 400;

export function supportsAudioRecording() {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function pickAudioMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";

  return (
    PREFERRED_MIME_TYPES.find((mime) => MediaRecorder.isTypeSupported(mime)) ||
    ""
  );
}

export function extensionForMime(mimeType) {
  const base = String(mimeType || "").split(";")[0].trim().toLowerCase();
  if (base.includes("mp4") || base.includes("m4a")) return "m4a";
  if (base.includes("ogg")) return "ogg";
  if (base.includes("wav")) return "wav";
  if (base.includes("mpeg") || base.includes("mp3")) return "mp3";
  return "webm";
}

export function audioCaptureErrorMessage(err) {
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Microphone access was denied. Allow microphone permissions in your browser and try again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found. Check that a microphone is connected and try again.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Your microphone is busy in another app. Close it and try again.";
  }
  return "Could not start the microphone. Check your browser permissions.";
}

function createSegmentRecorder(stream, preferredMime) {
  const recorder = preferredMime
    ? new MediaRecorder(stream, { mimeType: preferredMime })
    : new MediaRecorder(stream);
  const chunks = [];

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start(250);

  return {
    mimeType: recorder.mimeType || preferredMime || "audio/webm",
    finish() {
      return new Promise((resolve) => {
        const finalize = () => {
          const finalMime =
            recorder.mimeType || preferredMime || "audio/webm";
          resolve({
            blob: new Blob(chunks, { type: finalMime }),
            mimeType: finalMime,
          });
        };

        if (recorder.state === "inactive") {
          finalize();
          return;
        }

        recorder.onstop = finalize;
        recorder.onerror = finalize;
        try {
          recorder.stop();
        } catch {
          finalize();
        }
      });
    },
    abort() {
      recorder.onstop = null;
      recorder.onerror = null;
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        // Ignore stop errors during abort.
      }
    },
  };
}

/**
 * Starts a real-time, VAD-segmented microphone capture over a single
 * MediaStream. Standalone valid audio segments are flushed automatically on
 * natural pauses (~650ms) or every ~7.5s and passed to `onSegment(blob, mime)`
 * so Whisper transcribes continuously while the user speaks.
 */
export async function startAudioCapture({ onLevel, onSegment } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const preferredMime = pickAudioMimeType();
  let currentSegment = createSegmentRecorder(stream, preferredMime);
  let segmentStartedAt = Date.now();
  let lastSpeechAt = 0;
  let hasSpeechInSegment = false;
  let rotating = false;
  let stopped = false;

  let audioCtx = null;
  let rafId = null;
  let monitorInterval = null;

  const rotateSegment = async () => {
    if (stopped || rotating || !currentSegment) return;
    rotating = true;

    const finishedSegment = currentSegment;
    const segmentHadSpeech = hasSpeechInSegment;

    // Immediately spin up the next recorder on the same live stream so
    // virtually zero audio is missed between utterances.
    currentSegment = createSegmentRecorder(stream, preferredMime);
    segmentStartedAt = Date.now();
    lastSpeechAt = 0;
    hasSpeechInSegment = false;

    try {
      const { blob, mimeType } = await finishedSegment.finish();
      if (
        !stopped &&
        segmentHadSpeech &&
        blob &&
        blob.size >= MIN_AUDIO_BYTES &&
        typeof onSegment === "function"
      ) {
        onSegment(blob, mimeType);
      }
    } finally {
      rotating = false;
    }
  };

  const AudioContextCtor =
    window.AudioContext || window.webkitAudioContext || null;
  if (AudioContextCtor) {
    try {
      audioCtx = new AudioContextCtor();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (stopped) return;
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i += 1) {
          const amp = Math.abs(data[i] - 128) / 128;
          if (amp > peak) peak = amp;
        }
        const level = Math.min(100, Math.round(peak * 160));
        if (level >= SPEECH_LEVEL_THRESHOLD) {
          hasSpeechInSegment = true;
          lastSpeechAt = Date.now();
        }
        if (typeof onLevel === "function") {
          onLevel(level);
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      audioCtx = null;
    }
  } else {
    // Fallback if AudioContext is unavailable: treat segments as containing speech.
    hasSpeechInSegment = true;
  }

  monitorInterval = setInterval(() => {
    if (stopped || rotating) return;
    const now = Date.now();
    const age = now - segmentStartedAt;
    const pausedMs = lastSpeechAt ? now - lastSpeechAt : 0;

    if (
      hasSpeechInSegment &&
      age >= MIN_SEGMENT_MS &&
      (pausedMs >= PAUSE_FLUSH_MS || age >= MAX_SEGMENT_MS)
    ) {
      rotateSegment();
    } else if (!hasSpeechInSegment && age >= MAX_SEGMENT_MS) {
      // Discard silent intervals cleanly to keep segment headers fresh without
      // hitting Whisper with silent audio.
      rotateSegment();
    }
  }, 200);

  const cleanupResources = () => {
    if (monitorInterval !== null) {
      clearInterval(monitorInterval);
      monitorInterval = null;
    }
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    stream.getTracks().forEach((track) => track.stop());
  };

  return {
    mimeType: currentSegment.mimeType,
    async stop() {
      if (stopped) return null;
      stopped = true;

      const tailSegment = currentSegment;
      const tailHadSpeech = hasSpeechInSegment || !audioCtx;
      currentSegment = null;

      if (!tailSegment) {
        cleanupResources();
        return null;
      }

      const { blob, mimeType } = await tailSegment.finish();
      cleanupResources();

      if (!tailHadSpeech || !blob || blob.size < MIN_AUDIO_BYTES) {
        return null;
      }
      return { blob, mimeType };
    },
    abort() {
      if (stopped) return;
      stopped = true;
      const active = currentSegment;
      currentSegment = null;
      if (active) active.abort();
      cleanupResources();
    },
  };
}
