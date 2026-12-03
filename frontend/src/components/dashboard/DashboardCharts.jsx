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
import { clampScore } from "../../lib/format";

function ChartEmpty({ text }) {
  return (
    <div className="mt-3 flex h-44 items-center justify-center border border-dashed border-app px-6 text-center text-xs text-muted">
      {text}
    </div>
  );
}

export function SkillGapPie({ matched = 0, missing = 0 }) {
  const total = matched + missing;

  if (total === 0) {
    return (
      <ChartEmpty text="Run a skill-gap analysis to compare matched and missing skills." />
    );
  }

  const data = [
    { name: "Matched", value: matched },
    { name: "Missing", value: missing },
  ];

  return (
    <div>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={42}
              outerRadius={68}
              paddingAngle={2}
              stroke="none"
            >
              <Cell fill="var(--accent)" />
              <Cell fill="var(--muted)" />
            </Pie>
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              itemStyle={{ color: "var(--fg)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[var(--accent)]" />
          Matched {matched}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[var(--muted)]" />
          Missing {missing}
        </span>
        <span>{Math.round((matched / total) * 100)}% match</span>
      </div>
    </div>
  );
}

export function InterviewScoreChart({ scores = [] }) {
  const recent = Array.isArray(scores) ? scores.slice(-8) : [];

  if (recent.length === 0) {
    return (
      <ChartEmpty text="Complete a mock interview to start tracking your scores." />
    );
  }

  const data = recent.map((score, index) => ({
    name: `#${index + 1}`,
    score: clampScore(score),
  }));

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "var(--muted)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: "var(--muted)" }}
            axisLine={false}
            tickLine={false}
            width={30}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_STYLE}
            itemStyle={{ color: "var(--fg)" }}
            labelStyle={{ color: "var(--muted)" }}
            cursor={{ fill: "var(--surface-2)" }}
          />
          <Bar dataKey="score" fill="var(--accent)" radius={[2, 2, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
