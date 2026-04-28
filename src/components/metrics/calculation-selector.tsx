"use client";

import type { CalculationSelectorProps } from "@/types/metrics";

export function CalculationSelector({
  childs,
  value,
  onChange,
}: CalculationSelectorProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
      <label className="text-sm font-medium text-slate-700 shrink-0">
        Calculation:
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
      >
        {childs.map((c) => (
          <option key={c.metric} value={c.metric}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}
