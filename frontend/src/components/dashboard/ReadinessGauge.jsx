import { motion } from "framer-motion";
import { EASE } from "../../constants/ui";
import { clampScore } from "../../lib/format";

export function ReadinessGauge({ score }) {
  const safe = clampScore(score);

  return (
    <div className="flex items-end gap-2">
      <span className="text-6xl font-semibold leading-none tracking-tight">
        {safe}
      </span>
      <span className="mb-2 small-text">/ 100</span>
    </div>
  );
}

export function ScoreLine({ label, value, bar }) {
  const safe = clampScore(bar);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="progress-track mt-1.5">
        <motion.div
          className="progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${safe}%` }}
          transition={{ duration: 0.8, ease: EASE }}
        />
      </div>
    </div>
  );
}
