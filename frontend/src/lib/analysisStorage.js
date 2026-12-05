const ANALYSIS_KEY = "lastAnalysis";

export function readStoredAnalysis() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ANALYSIS_KEY) || "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredAnalysis(result) {
  try {
    if (result && typeof result === "object") {
      localStorage.setItem(ANALYSIS_KEY, JSON.stringify(result));
    } else {
      localStorage.removeItem(ANALYSIS_KEY);
    }
  } catch {
    // Analysis persistence is optional.
  }
}

export function clearStoredAnalysis() {
  try {
    localStorage.removeItem(ANALYSIS_KEY);
  } catch {
    // Ignore storage failures.
  }
}
