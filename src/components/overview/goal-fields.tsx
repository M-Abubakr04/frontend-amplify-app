"use client";

import type { GoalFieldsProps } from "@/types/metrics";
import { apiDateToInput, inputDateToApi } from "@/lib/date-utils";

export function GoalFields({ fields, data, onChange }: GoalFieldsProps) {
  return (
    <div className="space-y-4">
      {fields.map((f, i) => (
        <div key={i} className="space-y-1">
          <label className="text-sm font-medium text-slate-700">{f.label}</label>
          <input
            type={f.type === "date" ? "date" : "number"}
            value={
              f.type === "date"
                ? apiDateToInput(data[f.name] ?? null)
                : (data[f.name] ?? "")
            }
            onChange={(e) =>
              onChange(
                f.name,
                f.type === "date" ? inputDateToApi(e.target.value) : e.target.value,
              )
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      ))}
    </div>
  );
}
