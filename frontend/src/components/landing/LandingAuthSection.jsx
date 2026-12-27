import { AnimatePresence, motion } from "framer-motion";
import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import LoginForm from "../auth/LoginForm";
import RegisterForm from "../auth/RegisterForm";

export default function LandingAuthSection({
  mode,
  onModeChange,
  prefillEmail,
  onLoginSuccess,
  onRegisterSuccess,
}) {
  return (
    <>
      <section
        id="get-started"
        className="border-t border-[#eceaf2] bg-[#f7f7fa] py-20 sm:py-24"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efe2fd] px-3 py-1 text-xs font-semibold text-[#6e2eb5]">
              <Sparkles className="h-3.5 w-3.5" />
              Student Workspace
            </span>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.1] tracking-tight text-[#1f1f1f] sm:text-4xl">
              Start Your{" "}
              <span className="text-[#6d6b75]">Placement Prep Workspace</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#5e5c66]">
              Sign in or create a free account to upload your resume, run
              evidence-verified role and JD analysis, generate your 3-month
              roadmap, and practice mock interviews with real-time Whisper ML.
            </p>

            <div className="mt-6 flex flex-wrap gap-5 text-xs font-medium text-[#4d4b4b]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#37bb40]" />
                JWT-secured workspace
              </span>
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#ba7df2]" />
                Private resume &amp; progress storage
              </span>
            </div>
          </div>

          <div className="lp-auth-shell mx-auto w-full max-w-md rounded-[28px] border border-[#e6e4ee] bg-white p-6 shadow-xl shadow-purple-950/[0.06] sm:p-7">
            <h3 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h3>
            <p className="mt-1 text-xs text-[#6d6b75]">
              {mode === "login"
                ? "Sign in to continue to your placement dashboard."
                : "Start building your personalized placement plan."}
            </p>

            <div className="mt-5 grid grid-cols-2 rounded-full border border-[#e6e4ee] bg-[#f7f7fa] p-1">
              {["login", "register"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onModeChange(tab)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition ${
                    mode === tab
                      ? "bg-[#ba7df2] text-[#160c24] shadow-sm"
                      : "text-[#6d6b75] hover:text-[#1f1f1f]"
                  }`}
                >
                  {tab === "login" ? "Sign In" : "Register"}
                </button>
              ))}
            </div>

            <div className="mt-5">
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
          </div>
        </div>
      </section>

      <footer className="lp-dark-band border-t border-white/10 py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ba7df2] text-[#140921]">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-white">
              Placement Prep
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-white/65">
            <a href="#home" className="text-white/65 no-underline hover:text-white">
              Home
            </a>
            <a
              href="#features"
              className="text-white/65 no-underline hover:text-white"
            >
              Features
            </a>
            <a
              href="#tracks"
              className="text-white/65 no-underline hover:text-white"
            >
              Tracks
            </a>
            <a
              href="#workflow"
              className="text-white/65 no-underline hover:text-white"
            >
              Workflow
            </a>
          </div>

          <p className="text-xs text-white/55">
            Powered by Groq LLM &amp; Whisper ML · JWT-protected
          </p>
        </div>
      </footer>
    </>
  );
}
