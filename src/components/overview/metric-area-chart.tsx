"use client";

import type { MetricAreaChartProps } from "@/types/metrics";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export function MetricAreaChart({ entries, label, goalLabel }: MetricAreaChartProps) {
  const hasData = entries.some((e) => e.result != null || e.goal != null);
  if (!hasData) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No data for this date range
      </div>
    );
  }
  const chartData = entries.map((e) => ({
    date: e.date,
    result: e.result,
    goal: e.goal,
  }));
  const allVals = entries
    .flatMap((e) => [e.result, e.goal])
    .filter((v): v is number => v != null);
  const maxVal = allVals.length > 0 ? Math.max(...allVals) : 100;
  const yMax = Math.ceil(maxVal * 1.15);

  return (
    <div style={{ height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 16, bottom: 4, left: 4 }}>
          <defs>
            <linearGradient id="ovGradR" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.03} />
            </linearGradient>
            <linearGradient id="ovGradG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, () => yMax]}
            allowDataOverflow
            tickFormatter={(v: number) => Math.round(v).toString()}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 10,
              borderColor: "#e2e8f0",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ fontSize: 12, paddingBottom: 4 }}
            formatter={(v) =>
              v === "result" ? label || "Result" : goalLabel || "Goal"
            }
          />
          <Area
            type="monotone"
            dataKey="result"
            stroke="#3b82f6"
            strokeWidth={2.5}
            fill="url(#ovGradR)"
            baseValue={0}
            dot={{ r: 3, fill: "#3b82f6", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 5, strokeWidth: 0 }}
            connectNulls
          />
          <Area
            type="monotone"
            dataKey="goal"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="6 3"
            fill="url(#ovGradG)"
            baseValue={0}
            dot={{ r: 2.5, fill: "#f59e0b", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 4, strokeWidth: 0 }}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
