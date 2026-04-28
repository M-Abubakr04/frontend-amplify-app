"use client";

import { Calendar } from "lucide-react";
import { apiDateToInput } from "@/lib/date-utils";
import { GoalValueInput } from "@/components/goals/goal-value-input";
import type { GoalRowProps } from "@/types/profiles";

export function GoalRow({
  goal,
  index,
  onValueChange,
  onDateChange,
  onArrayValueChange,
  measurementSystem,
}: GoalRowProps) {
  return (
    <tr className="group transition-colors hover:bg-slate-50/50">
      <td className="px-6 py-4">
        <div className="flex flex-col">
          <span className="font-semibold text-slate-900">{goal.metric}</span>
          <span className="text-[10px] uppercase tracking-tight text-slate-400">
            {goal.name.replace(/_/g, " ")}
          </span>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex flex-col">
          <span className="font-medium text-slate-700">{goal.result || "—"}</span>
          <span className="text-xs text-slate-400">{goal.date || ""}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        {goal.classification ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {goal.classification}
          </span>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </td>
      <td className="px-6 py-4">
        <div className="relative max-w-[160px]">
          <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="date"
            value={apiDateToInput(goal.goal_date)}
            onChange={(e) => onDateChange(index, e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </td>
      <td className="px-6 py-4">
        <GoalValueInput
          goal={goal}
          index={index}
          onValueChange={onValueChange}
          onArrayValueChange={onArrayValueChange}
          measurementSystem={measurementSystem}
        />
      </td>
    </tr>
  );
}
