import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "./constants/ui";
import {
  TOKEN_KEY,
  clearSession,
  readStoredUser,
  saveSession,
  saveStoredUser,
} from "./lib/authStorage";
import { applyTheme, getInitialTheme } from "./lib/theme";
import { clearStoredAnalysis } from "./lib/analysisStorage";
import { clearStoredRoadmapData } from "./lib/roadmapStorage";
import AuthScreen from "./components/auth/AuthScreen";
import Dashboard from "./components/dashboard/Dashboard";

export default function App() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [prefillEmail, setPrefillEmail] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  function handleLoginSuccess(nextToken, nextUser) {
    saveSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }

  function handleRegisterSuccess(email) {
    setPrefillEmail(email);
    setMode("login");
  }

  function handleLogout() {
    clearSession();
    clearStoredAnalysis();
    clearStoredRoadmapData();
    setToken(null);
    setUser(null);
    setPrefillEmail("");
    setMode("login");
  }

  function handleSkillsUpdated(skills, uploadData) {
    setUser((previous) => {
      const next = {
        ...(previous || {}),
        skills,
        resumeSkills: uploadData?.resumeSkills ?? skills,
        targetRole: uploadData?.targetRole ?? previous?.targetRole ?? "",
        targetRoleSkills:
          uploadData?.targetRoleSkills ?? previous?.targetRoleSkills ?? [],
        targetRoleSkillsSource:
          uploadData?.targetRoleSkillsSource ??
          previous?.targetRoleSkillsSource ??
          "",
        predictedRoles: Array.isArray(uploadData?.predictedRoles)
          ? uploadData.predictedRoles
          : (previous?.predictedRoles ?? []),
        resumeSummary:
          typeof uploadData?.resumeSummary === "string"
            ? uploadData.resumeSummary
            : (previous?.resumeSummary ?? ""),
      };
      saveStoredUser(next);
      return next;
    });
  }

  function handleTargetRoleUpdated(targetRole) {
    const nextRole = typeof targetRole === "string" ? targetRole.trim() : "";

    if (!nextRole) return;

    setUser((previous) => {
      if (!previous || previous.targetRole === nextRole) return previous;

      const next = { ...previous, targetRole: nextRole };
      saveStoredUser(next);
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-app text-app">
      <AnimatePresence mode="wait">
        {token ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <Dashboard
              user={user}
              onLogout={handleLogout}
              onSkillsUpdated={handleSkillsUpdated}
              onTargetRoleUpdated={handleTargetRoleUpdated}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          </motion.div>
        ) : (
          <motion.div
            key="auth"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <AuthScreen
              mode={mode}
              onModeChange={setMode}
              prefillEmail={prefillEmail}
              onLoginSuccess={handleLoginSuccess}
              onRegisterSuccess={handleRegisterSuccess}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
