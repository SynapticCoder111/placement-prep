import { Skeleton } from "../ui";

/** Compact KPI card used in the dashboard hero. */
export default function Metric({
  label,
  value,
  unit,
  hint,
  explanation,
  loading,
  compact = false,
}) {
  return (
    <div className="panel-2 p-4">
      <p className="caption">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-16" />
      ) : (
        <p
          className={`mt-2 font-semibold tracking-tight ${
            compact ? "text-base leading-6" : "text-3xl"
          }`}
        >
          {value}
          {unit && <span className="small-text"> {unit}</span>}
        </p>
      )}
      {hint && <p className="mt-1 small-text">{hint}</p>}
      {explanation && (
        <p className="mt-1 text-xs leading-5 text-muted">{explanation}</p>
      )}
    </div>
  );
}
