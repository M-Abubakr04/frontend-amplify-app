"use client";

import { Calendar } from "lucide-react";
import { apiDateToInput } from "@/lib/date-utils";
import { GoalValueInput } from "@/components/goals/goal-value-input";
import type { GoalRowProps } from "@/types/profiles";

export function GoalCard({
  goal,
  index,
  onValueChange,
  onDateChange,
  onArrayValueChange,
  measurementSystem,
}: GoalRowProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h3 className="font-bold text-slate-900">{goal.metric}</h3>
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            {goal.category}
          </p>
        </div>
        {goal.classification && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {goal.classification}
          </span>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-3">
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">
            Recent Result
          </p>
          <p className="mt-0.5 font-bold text-slate-700">{goal.result || "—"}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">Recent Date</p>
          <p className="mt-0.5 font-bold text-slate-700">{goal.date || "—"}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-tight text-slate-500">
            Goal Date
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="date"
              value={apiDateToInput(goal.goal_date)}
              onChange={(e) => onDateChange(index, e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 py-2.5 text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-tight text-slate-500">
            Goal Value
          </label>
          <div>
            <GoalValueInput
              goal={goal}
              index={index}
              onValueChange={onValueChange}
              onArrayValueChange={onArrayValueChange}
              measurementSystem={measurementSystem}
              fullWidth
            />
          </div>
        </div>
      </div>
    </div>
  );
}
