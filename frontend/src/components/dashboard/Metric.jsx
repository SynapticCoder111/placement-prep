import { Skeleton } from "../ui";

const TONES = {
  indigo: {
    icon: "border-indigo-400/15 bg-indigo-500/10 text-indigo-300",
    value: "text-white",
  },
  emerald: {
    icon: "border-emerald-400/15 bg-emerald-500/10 text-emerald-300",
    value: "text-white",
  },
  cyan: {
    icon: "border-cyan-400/15 bg-cyan-500/10 text-cyan-300",
    value: "text-white",
  },
};

/** Compact KPI card used in the dashboard hero. */
export default function Metric({
  icon: Icon,
  label,
  value,
  hint,
  loading,
  tone = "indigo",
}) {
  const active = TONES[tone] || TONES.indigo;

  return (
    <div className="glass-inset rounded-2xl p-3.5">
      <div className="flex items-center gap-2">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-lg border ${active.icon}`}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
        </span>
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
          {label}
        </p>
      </div>
      {loading ? (
        <Skeleton className="mt-2.5 h-7 w-16" />
      ) : (
        <p className={`mt-2 text-2xl font-bold tracking-tight ${active.value}`}>
          {value}
        </p>
      )}
      <p className="mt-0.5 truncate text-[10px] text-slate-500">{hint}</p>
    </div>
  );
}
