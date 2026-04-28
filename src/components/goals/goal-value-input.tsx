"use client";

import { cn } from "@/lib/utils";
import { secondsToHms } from "@/lib/time-utils";
import type { GoalValueInputProps } from "@/types/profiles";

export function GoalValueInput({
  goal,
  index,
  onValueChange,
  onArrayValueChange,
  measurementSystem,
  fullWidth = false,
}: GoalValueInputProps) {
  const inputCls = cn(
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
    !fullWidth && "max-w-[140px]",
  );

  if (goal.type === "time") {
    const hmsValue = secondsToHms(goal.goal_value as string | number);
    return (
      <input
        type="text"
        value={hmsValue}
        placeholder="HH:MM:SS"
        onChange={(e) => onValueChange(index, e.target.value)}
        className={inputCls}
      />
    );
  }

  if (goal.type === "array") {
    if (measurementSystem === "imperial" && Array.isArray(goal.goal_value)) {
      return (
        <div className="flex gap-2">
          {goal.goal_value.map((item, ai) => (
            <div key={item.name} className="relative flex-1">
              <input
                type="text"
                value={item.value ?? ""}
                onChange={(e) => onArrayValueChange(index, ai, e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                placeholder={item.name.split("_").pop()?.toUpperCase()}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-300 uppercase pointer-events-none">
                {item.name.split("_").pop()}
              </span>
            </div>
          ))}
        </div>
      );
    } else {
      return (
        <input
          type="text"
          value={
            typeof goal.goal_value === "string" || typeof goal.goal_value === "number"
              ? goal.goal_value
              : ""
          }
          onChange={(e) => onValueChange(index, e.target.value)}
          className={inputCls}
        />
      );
    }
  }

  return (
    <input
      type="text"
      value={(goal.goal_value as string | number) ?? ""}
      onChange={(e) => onValueChange(index, e.target.value)}
      className={inputCls}
    />
  );
}
