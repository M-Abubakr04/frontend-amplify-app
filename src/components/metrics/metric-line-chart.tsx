"use client";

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
import type { MetricLineChartProps } from "@/types/metrics";

export function MetricLineChart({ entries, label, goalLabel }: MetricLineChartProps) {
  const hasData = entries.some((e) => e.result != null || e.goal != null);

  if (!hasData) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No data for this date range
      </div>
    );
  }

  const chartData = entries.map((e) => ({
    date: e.date,
    result: e.result,
    goal: e.goal,
  }));

  // Y domain: always start from 0, whole-number ceiling with padding
  const allVals = entries
    .flatMap((e) => [e.result, e.goal])
    .filter((v): v is number => v != null);
  const maxVal = allVals.length > 0 ? Math.max(...allVals) : 100;
  const yMax = Math.ceil(maxVal * 1.15);
  const yDomain: [number, number] = [0, yMax];

  return (
    <div className="w-full" style={{ height: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 12, right: 24, bottom: 8, left: 8 }}>
          <defs>
            <linearGradient id="gradResult" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.03} />
            </linearGradient>
            <linearGradient id="gradGoal" x1="0" y1="0" x2="0" y2="1">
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
            domain={[0, () => yDomain[1]]}
            allowDataOverflow={true}
            tickFormatter={(v: number) => Math.round(v).toString()}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 10,
              borderColor: "#e2e8f0",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            }}
            labelStyle={{ color: "#475569", fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: "#334155" }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ fontSize: 12, paddingBottom: 8 }}
            formatter={(value) =>
              value === "result" ? label || "Result" : goalLabel || "Goal"
            }
          />
          <Area
            type="monotone"
            dataKey="result"
            stroke="#3b82f6"
            strokeWidth={2.5}
            fill="url(#gradResult)"
            baseValue={0}
            dot={{ r: 4, fill: "#3b82f6", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 6, strokeWidth: 0 }}
            connectNulls={true}
          />
          <Area
            type="monotone"
            dataKey="goal"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="6 3"
            fill="url(#gradGoal)"
            baseValue={0}
            dot={{ r: 3, fill: "#f59e0b", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 5, strokeWidth: 0 }}
            connectNulls={true}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
