import { useRef, useState } from "react";
import axios from "axios";
import { API_BASE_URL, getErrorMessage } from "../../api";
import {
  CUSTOM_ROLE_OPTION,
  readStoredTargetRole,
  toRoleInputState,
} from "../../constants/roles";
import AnalysisResults from "./AnalysisResults";
import RoleCombobox from "./RoleCombobox";

const MAX_SIZE = 5 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeAnalysis({
  targetRole,
  hasExistingResume,
  result,
  onAnalyzed,
  onSkillsUpdated,
  onAnalysisStart,
  onAnalysisEnd,
  roadmapPlan,
  roadmapLoading,
  roadmapError,
  onGenerateRoadmap,
  onViewRoadmap,
  isActive,
}) {
  const initialRole = toRoleInputState(targetRole || readStoredTargetRole());
  const inputRef = useRef(null);
  const [roleSelection, setRoleSelection] = useState(initialRole.selection);
  const [customRole, setCustomRole] = useState(initialRole.customRole);
  const [file, setFile] = useState(null);
  const [hasSavedResume, setHasSavedResume] = useState(false);
  const [jobDescription, setJobDescription] = useState(
    result?.jobDescription || ""
  );
  const [showJobDescription, setShowJobDescription] = useState(
    Boolean(result?.jobDescription)
  );
  const [collapsed, setCollapsed] = useState(Boolean(result));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeTargetRole =
    roleSelection === CUSTOM_ROLE_OPTION ? customRole.trim() : roleSelection;
  const canUseSavedResume = hasExistingResume || hasSavedResume;

  function acceptFile(next) {
    setError("");

    if (!next) return;

    const isPdf =
      next.type === "application/pdf" ||
      next.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setFile(null);
      setError("Only PDF files are allowed.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (next.size > MAX_SIZE) {
      setFile(null);
      setError("The PDF must be 5 MB or smaller.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setFile(next);
  }

  function handleDrop(event) {
    event.preventDefault();
    if (loading) return;
    acceptFile(event.dataTransfer.files?.[0] || null);
  }

  async function handleAnalyze(event) {
    event.preventDefault();
    setError("");

    if (!activeTargetRole) {
      setError(
        roleSelection === CUSTOM_ROLE_OPTION
          ? "Enter a custom target role."
          : "Select a target role."
      );
      return;
    }

    if (!file && !canUseSavedResume) {
      setError("Upload a PDF resume before running the analysis.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("You are not logged in. Please log in again.");
      return;
    }

    setLoading(true);
    onAnalysisStart?.();
    let savedRole = activeTargetRole;

    try {
      if (file) {
        const formData = new FormData();
        formData.append("resume", file);
        formData.append("targetRole", activeTargetRole);

        // Do not set Content-Type: the browser must add the multipart boundary.
        const { data: uploadResponse } = await axios.post(
          `${API_BASE_URL}/resume/upload`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const uploadData = uploadResponse?.data ?? null;
        const nextSkills = Array.isArray(uploadData?.resumeSkills)
          ? uploadData.resumeSkills
          : Array.isArray(uploadData?.skills)
            ? uploadData.skills
            : [];

        savedRole = uploadData?.targetRole || activeTargetRole;
        const nextRole = toRoleInputState(savedRole);
        setRoleSelection(nextRole.selection);
        setCustomRole(nextRole.customRole);
        setHasSavedResume(true);
        setFile(null);
        if (inputRef.current) inputRef.current.value = "";

        onSkillsUpdated?.(nextSkills, uploadData);
      }

      const { data: analysisResponse } = await axios.post(
        `${API_BASE_URL}/resume/analyze`,
        {
          targetRole: savedRole,
          jobDescription: jobDescription.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const nextResult = analysisResponse?.data ?? null;

      if (!nextResult) {
        throw new Error("The server did not return an analysis result.");
      }

      if (nextResult.targetRole) {
        const nextRole = toRoleInputState(nextResult.targetRole);
        setRoleSelection(nextRole.selection);
        setCustomRole(nextRole.customRole);
      }

      onAnalyzed?.(nextResult);
      setCollapsed(true);
    } catch (err) {
      setError(
        err?.response?.status === 401
          ? "Your session has expired. Please log in again."
          : getErrorMessage(err, "Could not analyze the resume.")
      );
    } finally {
      setLoading(false);
      onAnalysisEnd?.();
    }
  }

  return (
    <section className="panel p-5 sm:p-6">
      <header>
        <p className="caption">Analysis</p>
        <h2 className="h2 mt-1">Resume analysis</h2>
        <p className="mt-1 small-text">
          Upload a resume, choose the role you want, and add the job description
          if you have one. Everything is evaluated together in one analysis.
        </p>
      </header>

      {collapsed && result ? (
        <div className="panel-2 mt-5 flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="caption">Current inputs</p>
            <p className="mt-1 body-text font-semibold">
              {result.targetRole || activeTargetRole}
            </p>
            <p className="mt-1 small-text">
              {result.usedJobDescription
                ? "Job description included"
                : "Role-only analysis"}{" "}
              · Saved resume
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="btn btn-secondary btn-sm"
          >
            Edit inputs
          </button>
        </div>
      ) : (
        <form onSubmit={handleAnalyze} className="mt-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="label">Resume PDF</p>
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className={`dropzone flex min-h-40 cursor-pointer flex-col items-center justify-center px-5 py-6 text-center ${
                  file ? "border-[var(--fg)]" : ""
                } ${loading ? "pointer-events-none opacity-60" : ""}`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  disabled={loading}
                  onChange={(event) =>
                    acceptFile(event.target.files?.[0] || null)
                  }
                />
                <span className="max-w-full truncate text-sm font-semibold">
                  {file
                    ? file.name
                    : canUseSavedResume
                      ? "Using your saved resume"
                      : "Choose a PDF"}
                </span>
                <span className="mt-1 small-text">
                  {file
                    ? `${formatBytes(file.size)} · ready to upload`
                    : canUseSavedResume
                      ? "Choose a new PDF to replace it"
                      : "or drag and drop it here"}
                </span>
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <RoleCombobox
                  id="analysis-target-role"
                  label="Target role"
                  value={roleSelection}
                  customRole={customRole}
                  onChange={(selection, nextCustomRole) => {
                    setRoleSelection(selection);
                    setCustomRole(nextCustomRole || "");
                    setError("");
                  }}
                  disabled={loading}
                />

                {roleSelection === CUSTOM_ROLE_OPTION && (
                  <div className="mt-2">
                    <label htmlFor="analysis-custom-role" className="label">
                      Custom target role{" "}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      id="analysis-custom-role"
                      type="text"
                      value={customRole}
                      onChange={(event) => {
                        setCustomRole(event.target.value);
                        setError("");
                      }}
                      maxLength={80}
                      disabled={loading}
                      placeholder="e.g. Clinical Trial Coordinator"
                      autoComplete="off"
                      required
                      aria-required="true"
                      aria-describedby="analysis-custom-role-hint"
                      className="input"
                    />
                    <p id="analysis-custom-role-hint" className="mt-1 small-text">
                      Required. This role is sent to the resume analysis.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (showJobDescription) {
                      setJobDescription("");
                      setShowJobDescription(false);
                    } else {
                      setShowJobDescription(true);
                    }
                  }}
                  aria-expanded={showJobDescription}
                  className="text-sm font-semibold text-app underline decoration-[var(--border)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                >
                  {showJobDescription
                    ? "Remove job description"
                    : "Add job description (optional)"}
                </button>

                {showJobDescription && (
                  <div className="mt-2">
                    <label htmlFor="analysis-jd" className="label">
                      Job description
                    </label>
                    <textarea
                      id="analysis-jd"
                      rows={5}
                      value={jobDescription}
                      onChange={(event) => setJobDescription(event.target.value)}
                      disabled={loading}
                      placeholder="Paste the job description to make the match more specific..."
                      className="input"
                    />
                    <p className="mt-1 small-text">
                      Optional. The analysis will use both the role and this
                      description.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-app pt-4">
            <p className="small-text">
              {canUseSavedResume
                ? "Your saved resume is used unless you choose a new PDF."
                : "Upload a PDF to enable the analysis."}
            </p>
            <button
              type="submit"
              disabled={
                loading || !activeTargetRole || (!file && !canUseSavedResume)
              }
              className="btn btn-primary"
            >
              {loading ? "Analyzing..." : "Analyze resume"}
            </button>
          </div>
        </form>
      )}

      {result ? (
        <AnalysisResults
          result={result}
          isActive={isActive}
          roadmapPlan={roadmapPlan}
          roadmapLoading={roadmapLoading}
          roadmapError={roadmapError}
          onGenerateRoadmap={onGenerateRoadmap}
          onViewRoadmap={onViewRoadmap}
        />
      ) : (
        <div className="mt-5 border border-dashed border-app px-4 py-5">
          <p className="small-text">
            Your score, priority gaps, matched skills, and charts will appear
            here after you run the analysis.
          </p>
        </div>
      )}
    </section>
  );
}
