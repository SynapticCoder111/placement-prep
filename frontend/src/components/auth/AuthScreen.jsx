import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "../../constants/ui";
import ThemeToggle from "../layout/ThemeToggle";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

const AUTH_FEATURES = [
  {
    title: "Skill-gap scan",
    copy: "See exactly what separates you from the role you want.",
  },
  {
    title: "Three-month roadmap",
    copy: "A month-by-month plan you can actually finish.",
  },
  {
    title: "Mock interviews",
    copy: "Role-specific practice with instant feedback.",
  },
  {
    title: "Private workspace",
    copy: "Your resume and progress stay in your account.",
  },
];

export default function AuthScreen({
  mode,
  onModeChange,
  prefillEmail,
  onLoginSuccess,
  onRegisterSuccess,
  theme,
  onToggleTheme,
}) {
  return (
    <main className="min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <p className="text-sm font-semibold tracking-tight">Placement Prep</p>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="mx-auto mt-12 grid w-full max-w-6xl items-start gap-12 lg:mt-20 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <p className="caption">Placement preparation</p>
          <h1 className="display mt-4 max-w-2xl">
            Turn your resume into a placement plan.
          </h1>
          <p className="lead mt-6 max-w-xl">
            Measure your readiness, close skill gaps, follow a focused roadmap,
            and rehearse interviews for the role you are targeting.
          </p>

          <div className="mt-10 grid max-w-2xl gap-x-8 gap-y-5 sm:grid-cols-2">
            {AUTH_FEATURES.map((feature) => (
              <div key={feature.title} className="border-t border-app pt-4">
                <h2 className="h3">{feature.title}</h2>
                <p className="mt-1 small-text">{feature.copy}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
          className="w-full max-w-md justify-self-center lg:justify-self-end"
        >
          <div className="panel p-6 sm:p-7">
            <p className="caption">Student workspace</p>
            <h2 className="h1 mt-2">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-2 small-text">
              {mode === "login"
                ? "Sign in to continue to your placement dashboard."
                : "Start building your personalized placement plan."}
            </p>

            <div className="mt-6 grid grid-cols-2 border border-app">
              {["login", "register"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onModeChange(tab)}
                  className={`px-4 py-2 text-sm font-semibold capitalize transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    mode === tab
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "text-muted hover:text-app"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="mt-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                >
                  {mode === "login" ? (
                    <LoginForm
                      initialEmail={prefillEmail}
                      onSuccess={onLoginSuccess}
                    />
                  ) : (
                    <RegisterForm onSuccess={onRegisterSuccess} />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="mt-6 border-t border-app pt-4 text-center small-text">
              Secure authentication powered by JWT
            </p>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
