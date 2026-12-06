import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { INTERVIEW_SCORE_MAX } from "../../constants/score";
import { CHART_TOOLTIP_STYLE } from "../../constants/ui";
import { clampScore } from "../../lib/format";

function ChartEmpty({ text }) {
  return (
    <div className="flex h-44 items-center justify-center border border-dashed border-app px-6 text-center text-xs text-muted">
      {text}
    </div>
  );
}

export default function InterviewScoreChart({
  scores = [],
  scoreMax = INTERVIEW_SCORE_MAX,
}) {
  const recent = Array.isArray(scores) ? scores.slice(-8) : [];

  if (recent.length === 0) {
    return (
      <ChartEmpty text="Complete a mock interview to start tracking your scores." />
    );
  }

  const data = recent.map((score, index) => ({
    name: `#${index + 1}`,
    score: clampScore(score, scoreMax),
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
            domain={[0, scoreMax]}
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
          <Bar
            dataKey="score"
            fill="var(--accent)"
            radius={[2, 2, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
