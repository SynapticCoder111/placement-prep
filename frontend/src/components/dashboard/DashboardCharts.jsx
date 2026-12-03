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
import { BarChart3, PieChart as PieChartIcon, Sparkles } from "lucide-react";
import { CHART_TOOLTIP_STYLE } from "../../constants/ui";
import { clampScore } from "../../lib/format";

function ChartEmpty({ icon: Icon = Sparkles, text }) {
  return (
    <div className="mt-3 flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 bg-slate-950/30 px-6 text-center text-xs text-slate-500">
      <Icon className="h-5 w-5 text-slate-600" />
      {text}
    </div>
  );
}

export function SkillGapPie({ matched = 0, missing = 0 }) {
  const total = matched + missing;

  if (total === 0) {
    return (
      <ChartEmpty
        icon={PieChartIcon}
        text="Run a skill-gap analysis to compare matched and missing skills."
      />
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
              paddingAngle={3}
              stroke="none"
            >
              <Cell fill="#34d399" />
              <Cell fill="#fb7185" />
            </Pie>
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              itemStyle={{ color: "#c7d2fe" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Matched {matched}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          Missing {missing}
        </span>
        <span className="text-slate-500">
          {Math.round((matched / total) * 100)}% match
        </span>
      </div>
    </div>
  );
}

export function InterviewScoreChart({ scores = [] }) {
  const recent = Array.isArray(scores) ? scores.slice(-8) : [];

  if (recent.length === 0) {
    return (
      <ChartEmpty
        icon={BarChart3}
        text="Complete a mock interview to start tracking your scores."
      />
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
            stroke="rgba(148,163,184,0.13)"
          />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
            width={30}
          />
          <Tooltip
            contentStyle={CHART_TOOLTIP_STYLE}
            itemStyle={{ color: "#c7d2fe" }}
            labelStyle={{ color: "#94a3b8" }}
            cursor={{ fill: "rgba(99,102,241,0.08)" }}
          />
          <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={36}>
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={
                  entry.score >= 75
                    ? "#34d399"
                    : entry.score >= 50
                      ? "#fbbf24"
                      : "#fb7185"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
