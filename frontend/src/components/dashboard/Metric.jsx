import { Skeleton } from "../ui";

/** Compact KPI card used in the dashboard hero. */
export default function Metric({ label, value, hint, loading }) {
  return (
    <div className="panel-2 p-4">
      <p className="caption">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-16" />
      ) : (
        <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      )}
      <p className="mt-1 truncate small-text">{hint}</p>
    </div>
  );
}
