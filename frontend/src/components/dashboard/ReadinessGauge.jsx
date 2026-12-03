import { motion } from "framer-motion";
import { EASE } from "../../constants/ui";
import { clampScore } from "../../lib/format";

export function ReadinessGauge({ score }) {
  const safe = clampScore(score);
  const stroke =
    safe >= 75 ? "#34d399" : safe >= 50 ? "#fbbf24" : "#fb7185";

  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 36 36" className="h-36 w-36 -rotate-90">
        <circle
          cx="18"
          cy="18"
          r="15.9"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="3"
        />
        <motion.circle
          cx="18"
          cy="18"
          r="15.9"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${safe} 100`}
          initial={{ strokeDasharray: "0 100" }}
          animate={{ strokeDasharray: `${safe} 100` }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold text-white">{safe}</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          / 100
        </span>
      </div>
    </div>
  );
}

export function ScoreLine({ label, value, bar, color }) {
  const safe = clampScore(bar);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-semibold text-white">{value}</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${safe}%` }}
          transition={{ duration: 0.8, ease: EASE }}
        />
      </div>
    </div>
  );
}
