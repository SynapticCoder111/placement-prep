import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_TOOLTIP_STYLE } from "../../constants/ui";

function ChartEmpty({ text }) {
  return (
    <div className="flex h-56 items-center justify-center border border-dashed border-app px-6 text-center text-xs text-muted">
      {text}
    </div>
  );
}

export function SkillCoverageChart({ matched = 0, missing = 0 }) {
  const total = matched + missing;

  if (total === 0) {
    return <ChartEmpty text="Run an analysis to see how much of the role your resume covers." />;
  }

  const matchPercentage = Math.round((matched / total) * 100);
  const data = [
    { name: "Matched", value: matched },
    { name: "Missing", value: missing },
  ];

  return (
    <div>
      <div className="relative h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
            >
              <Cell fill="var(--accent)" />
              <Cell fill="var(--chart-neutral)" />
            </Pie>
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              itemStyle={{ color: "var(--fg)" }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-semibold">{matchPercentage}%</span>
          <span className="caption">match</span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[var(--accent)]" />
          Matched {matched}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[var(--chart-neutral)]" />
          Missing {missing}
        </span>
      </div>
    </div>
  );
}

export function GapSeverityChart({ high = 0, medium = 0, low = 0 }) {
  const total = high + medium + low;

  if (total === 0) {
    return <ChartEmpty text="No skill gaps to prioritise yet." />;
  }

  const data = [
    { name: "High", value: high },
    { name: "Medium", value: medium },
    { name: "Low", value: low },
  ];

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            horizontal={false}
            strokeDasharray="3 3"
            stroke="var(--border)"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 10, fill: "var(--muted)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={64}
            tick={{ fontSize: 11, fill: "var(--muted)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_STYLE}
            itemStyle={{ color: "var(--fg)" }}
            labelStyle={{ color: "var(--muted)" }}
            cursor={{ fill: "var(--surface-2)" }}
          />
          <Bar dataKey="value" radius={[2, 2, 2, 2]} maxBarSize={24}>
            <Cell fill="var(--accent)" />
            <Cell fill="var(--chart-neutral)" />
            <Cell fill="var(--border)" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
