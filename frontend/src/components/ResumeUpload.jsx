import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import axios from "axios";
import { API_BASE_URL, getErrorMessage } from "../api";
import { Skeleton } from "./ui";

const MAX_SIZE = 5 * 1024 * 1024;
const DEFAULT_TARGET_ROLE = "Frontend Developer";
const CUSTOM_ROLE_OPTION = "__custom__";
const ROLE_OPTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "UI/UX Designer",
  "Marketing",
  "HR",
  "Teacher",
  "Lawyer",
  "Civil Engineer",
];

function readStoredTargetRole() {
  try {
    const stored = JSON.parse(localStorage.getItem("user"));
    const storedRole =
      typeof stored?.targetRole === "string" ? stored.targetRole.trim() : "";

    if (!storedRole || /^other(\s*\(.*\))?$/i.test(storedRole)) {
      return { selection: DEFAULT_TARGET_ROLE, customRole: "" };
    }

    if (ROLE_OPTIONS.includes(storedRole)) {
      return { selection: storedRole, customRole: "" };
    }

    return { selection: CUSTOM_ROLE_OPTION, customRole: storedRole };
  } catch {
    return { selection: DEFAULT_TARGET_ROLE, customRole: "" };
  }
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeUpload({ onUploaded }) {
  const inputRef = useRef(null);
  const [initialRole] = useState(readStoredTargetRole);
  const [file, setFile] = useState(null);
  const [roleSelection, setRoleSelection] = useState(initialRole.selection);
  const [customRole, setCustomRole] = useState(initialRole.customRole);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);

  const resolvedTargetRole =
    roleSelection === CUSTOM_ROLE_OPTION ? customRole.trim() : roleSelection;

  function acceptFile(next) {
    setStatus(null);
    setResult(null);

    if (!next) return;

    const isPdf =
      next.type === "application/pdf" ||
      next.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setFile(null);
      setStatus({ type: "error", message: "Only PDF files are allowed." });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (next.size > MAX_SIZE) {
      setFile(null);
      setStatus({ type: "error", message: "The PDF must be 5 MB or smaller." });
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

  async function handleUpload() {
    if (!file || loading) return;

    const roleToSend =
      roleSelection === CUSTOM_ROLE_OPTION ? customRole.trim() : roleSelection;

    if (!roleToSend) {
      setStatus({
        type: "error",
        message: "Enter the custom role you are preparing for.",
      });
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setStatus({
        type: "error",
        message: "You are not logged in. Please log in again.",
      });
      return;
    }

    setLoading(true);
    setStatus(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("targetRole", roleToSend);

      // Do not set Content-Type: the browser must add the multipart boundary.
      const { data } = await axios.post(
        `${API_BASE_URL}/resume/upload`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const message =
        data?.message || "Resume uploaded and parsed successfully.";
      const nextSkills = data?.data?.resumeSkills ?? data?.data?.skills ?? [];
      const savedRole = data?.data?.targetRole ?? roleToSend;
      const savedRoleSkills = data?.data?.targetRoleSkills;
      const savedRoleSkillsSource = data?.data?.targetRoleSkillsSource;

      setResult(data?.data || null);
      setStatus({ type: "success", message });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";

      // Reflect backend role normalization (e.g. "front end" -> Frontend Developer).
      if (ROLE_OPTIONS.includes(savedRole)) {
        setRoleSelection(savedRole);
        setCustomRole("");
      } else {
        setRoleSelection(CUSTOM_ROLE_OPTION);
        setCustomRole(savedRole);
      }

      // Keep the locally cached profile in sync before notifying the parent.
      try {
        const stored = JSON.parse(localStorage.getItem("user")) || {};
        const nextStored = {
          ...stored,
          targetRole: savedRole,
          skills: nextSkills,
          resumeSkills: nextSkills,
        };

        if (Array.isArray(savedRoleSkills)) {
          nextStored.targetRoleSkills = savedRoleSkills;
        }
        if (typeof savedRoleSkillsSource === "string") {
          nextStored.targetRoleSkillsSource = savedRoleSkillsSource;
        }
        if (Array.isArray(data?.data?.predictedRoles)) {
          nextStored.predictedRoles = data.data.predictedRoles;
        }
        if (typeof data?.data?.resumeSummary === "string") {
          nextStored.resumeSummary = data.data.resumeSummary;
        }

        localStorage.setItem("user", JSON.stringify(nextStored));
      } catch {
        // Ignore storage failures; the backend already saved the data.
      }

      if (Array.isArray(nextSkills)) onUploaded?.(nextSkills, data?.data || null);
    } catch (error) {
      const message =
        error?.response?.status === 401
          ? "Your session has expired. Please log in again."
          : getErrorMessage(error, "Could not upload the resume.");

      setStatus({ type: "error", message });
    } finally {
      setLoading(false);
    }
  }

  const resultSkills = result?.resumeSkills ?? result?.skills ?? [];

  return (
    <section className="panel p-5 sm:p-6">
      <header>
        <p className="caption">Step 1</p>
        <h2 className="h2 mt-1">Resume upload & role selection</h2>
        <p className="mt-1 small-text">
          Upload a text-based PDF and choose the role you are targeting. Preset
          roles use curated skills; custom roles are generated for you.
        </p>
      </header>

      <div className="mt-5">
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          className={`dropzone flex cursor-pointer flex-col items-center justify-center px-6 py-8 text-center ${
            file ? "border-[var(--fg)]" : ""
          } ${loading ? "pointer-events-none opacity-60" : ""}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={loading}
            onChange={(event) => acceptFile(event.target.files?.[0] || null)}
          />

          <span className="max-w-full truncate text-sm font-semibold">
            {file ? file.name : "Choose a PDF"}
          </span>
          <span className="mt-1 small-text">
            {file ? `${formatBytes(file.size)} · ready to upload` : "or drag and drop it here"}
          </span>
        </label>
      </div>

      <AnimatePresence initial={false}>
        {status && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            role={status.type === "error" ? "alert" : "status"}
            className={`mt-4 text-sm ${
              status.type === "success" ? "text-success" : "text-danger"
            }`}
          >
            {status.message}
          </motion.p>
        )}
      </AnimatePresence>

      {loading && <UploadSkeleton />}

      <AnimatePresence initial={false}>
        {!loading && result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="panel-2 mt-4 p-4"
          >
            <div className="flex flex-wrap gap-x-4 gap-y-1 small-text">
              <span>
                {result.characters?.toLocaleString()} characters extracted
              </span>
              <span>{result.targetRole || resolvedTargetRole}</span>
              {result.targetRoleSkillsSource === "ai" && (
                <span>AI-generated role skills</span>
              )}
              {result.truncated && <span>Resume text truncated</span>}
            </div>

            {Array.isArray(resultSkills) && resultSkills.length > 0 ? (
              <p className="mt-3 body-text">{resultSkills.join(" · ")}</p>
            ) : (
              <p className="mt-3 small-text">
                No known skills detected. Try a more detailed resume.
              </p>
            )}

            {result.resumeSummary && (
              <p className="mt-3 border-t border-app pt-3 small-text">
                {result.resumeSummary}
              </p>
            )}

            {Array.isArray(result.predictedRoles) &&
              result.predictedRoles.length > 0 && (
                <div className="mt-3 border-t border-app pt-3">
                  <p className="caption">Predicted role options</p>
                  <div className="mt-2">
                    {result.predictedRoles.map((item, idx) => (
                      <div
                        key={`${item.role}-${idx}`}
                        className="border-b border-app py-2 last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold">
                            {item.role}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                            {item.fitLevel || "Moderate"}
                          </span>
                        </div>
                        {item.reason && (
                          <p className="mt-0.5 text-xs leading-5 text-muted">
                            {item.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5">
        <label htmlFor="target-role" className="label">
          Target role
        </label>
        <select
          id="target-role"
          value={roleSelection}
          onChange={(event) => {
            const nextRole = event.target.value;
            setRoleSelection(nextRole);
            if (nextRole !== CUSTOM_ROLE_OPTION) setCustomRole("");
            setStatus(null);
            setResult(null);
          }}
          disabled={loading}
          className="input"
        >
          {ROLE_OPTIONS.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
          <option value={CUSTOM_ROLE_OPTION}>
            Other (type your custom role)
          </option>
        </select>

        <AnimatePresence initial={false}>
          {roleSelection === CUSTOM_ROLE_OPTION && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3"
            >
              <label htmlFor="custom-target-role" className="label">
                Custom role
              </label>
              <input
                id="custom-target-role"
                type="text"
                value={customRole}
                onChange={(event) => {
                  setCustomRole(event.target.value);
                  setStatus(null);
                  setResult(null);
                }}
                maxLength={80}
                disabled={loading}
                placeholder="e.g. Biotech Engineer"
                autoComplete="off"
                className="input"
              />
              <p className="mt-1 small-text">
                We will generate the top skills for this role.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-2 small-text">
          Your resume is compared against the skills expected for this role.
        </p>
      </div>

      <button
        type="button"
        onClick={handleUpload}
        disabled={!file || loading || !resolvedTargetRole}
        className="btn btn-primary mt-4 w-full"
      >
        {loading ? "Parsing resume..." : "Upload resume"}
      </button>
    </section>
  );
}

function UploadSkeleton() {
  return (
    <div className="panel-2 mt-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-5 w-24" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-14" />
        <Skeleton className="h-6 w-24" />
      </div>
    </div>
  );
}
