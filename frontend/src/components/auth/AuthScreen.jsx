import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  BrainCircuit,
  CheckCircle2,
  GraduationCap,
  LockKeyhole,
  Map as MapIcon,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { IconBadge } from "../ui";
import { EASE } from "../../constants/ui";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

const AUTH_FEATURES = [
  {
    icon: ScanSearch,
    title: "Deep skill-gap scan",
    copy: "See exactly what separates you from the role.",
  },
  {
    icon: MapIcon,
    title: "3-month roadmap",
    copy: "A month-by-month plan you can actually finish.",
  },
  {
    icon: BrainCircuit,
    title: "AI mock interviews",
    copy: "Role-specific practice with instant feedback.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    copy: "Your resume and progress stay in your account.",
  },
];

export default function AuthScreen({
  mode,
  onModeChange,
  prefillEmail,
  onLoginSuccess,
  onRegisterSuccess,
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.04fr_0.96fr]">
        <motion.section
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
          className="hidden lg:block"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered placement preparation
          </div>

          <h1 className="mt-6 max-w-2xl text-5xl font-semibold leading-[1.06] tracking-tight text-white xl:text-6xl">
            Turn your resume into a{" "}
            <span className="text-gradient">placement plan.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-slate-400">
            Measure your readiness, close skill gaps, follow a focused roadmap,
            and rehearse interviews with an AI coach built for your target role.
          </p>

          <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-2">
            {AUTH_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="glass-card rounded-2xl p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-indigo-500/10 text-indigo-300">
                    <feature.icon className="h-4 w-4" strokeWidth={1.8} />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {feature.title}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  {feature.copy}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Resume parsing
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Priority skill gaps
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Voice interviews
            </span>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
          className="w-full max-w-md justify-self-center lg:max-w-none"
        >
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-950/40">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Placement Prep</p>
              <p className="text-xs text-slate-400">AI placement intelligence</p>
            </div>
          </div>

          <div className="glass-panel rounded-[2rem] p-1.5">
            <div className="rounded-[1.55rem] bg-slate-950/25 p-5 sm:p-7">
              <div className="flex items-start gap-3">
                <IconBadge icon={GraduationCap} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
                    Student workspace
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                    {mode === "login" ? "Welcome back" : "Create your account"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {mode === "login"
                      ? "Sign in to continue to your placement dashboard."
                      : "Start building your personalized placement plan."}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/40 p-1">
                {["login", "register"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onModeChange(tab)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                      mode === tab
                        ? "bg-white/10 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-300"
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
                    initial={{ opacity: 0, x: mode === "login" ? -8 : 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: mode === "login" ? 8 : -8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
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

              <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-500">
                <LockKeyhole className="h-3 w-3" />
                Secure authentication powered by JWT
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
