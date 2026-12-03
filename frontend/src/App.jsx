import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "./constants/ui";
import {
  TOKEN_KEY,
  clearSession,
  readStoredUser,
  saveSession,
  saveStoredUser,
} from "./lib/authStorage";
import AmbientBackground from "./components/layout/AmbientBackground";
import AuthScreen from "./components/auth/AuthScreen";
import Dashboard from "./components/dashboard/Dashboard";

export default function App() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [prefillEmail, setPrefillEmail] = useState("");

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
          : previous?.predictedRoles ?? [],
        resumeSummary:
          typeof uploadData?.resumeSummary === "string"
            ? uploadData.resumeSummary
            : previous?.resumeSummary ?? "",
      };
      saveStoredUser(next);
      return next;
    });
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      <AmbientBackground />

      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {token ? (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <Dashboard
                user={user}
                onLogout={handleLogout}
                onSkillsUpdated={handleSkillsUpdated}
              />
            </motion.div>
          ) : (
            <motion.div
              key="auth"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <AuthScreen
                mode={mode}
                onModeChange={setMode}
                prefillEmail={prefillEmail}
                onLoginSuccess={handleLoginSuccess}
                onRegisterSuccess={handleRegisterSuccess}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
