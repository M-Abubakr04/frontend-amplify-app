"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { AccountMetric } from "@/types/account";

export function MetricsManagementMetricCard({
  item,
  onSave,
}: {
  item: AccountMetric;
  onSave: (id: number, daysBetween: number, isShow: number) => void;
}) {
  const [days, setDays] = useState(item.pivot.days_between ?? 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {item.category}
      </p>
      <h3 className="mt-0.5 font-bold text-slate-900">{item.metric}</h3>
      <div className="mt-4 flex items-center gap-6">
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold uppercase text-slate-400">
            Days Between
          </label>
          <input
            type="text"
            value={days === 0 ? "" : days}
            placeholder="—"
            onChange={(e) => setDays(Number(e.target.value.replace(/[^0-9]/g, "")))}
            onBlur={() => onSave(item.id, days, item.pivot.is_show)}
            className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold uppercase text-slate-400">Show</label>
          <input
            type="checkbox"
            checked={item.pivot.is_show === 1}
            onChange={(e) =>
              onSave(item.id, item.pivot.days_between, e.target.checked ? 1 : 0)
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>
  );
}

export function MetricsManagementMeasurementSelector({
  system,
  isPending,
  onChange,
}: {
  system: string;
  isPending: boolean;
  onChange: (val: string) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-slate-700">Measurement System</span>
      <select
        value={system}
        onChange={(e) => onChange(e.target.value)}
        disabled={isPending}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
      >
        <option value="imperial">Imperial</option>
        <option value="metric">Metric</option>
      </select>
      {isPending && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
    </div>
  );
}

export function MetricsManagementMetricRowDesktop({
  item,
  onSave,
}: {
  item: AccountMetric;
  onSave: (id: number, daysBetween: number, isShow: number) => void;
}) {
  const [days, setDays] = useState(item.pivot.days_between ?? 0);

  return (
    <tr className="transition-colors hover:bg-slate-50/50">
      <td className="px-6 py-4 font-medium text-slate-800">{item.metric}</td>
      <td className="px-6 py-4">
        <input
          type="text"
          value={days === 0 ? "" : days}
          placeholder="—"
          onChange={(e) => setDays(Number(e.target.value.replace(/[^0-9]/g, "")))}
          onBlur={() => onSave(item.id, days, item.pivot.is_show)}
          className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
      </td>
      <td className="px-6 py-4 text-center">
        <input
          type="checkbox"
          checked={item.pivot.is_show === 1}
          onChange={(e) =>
            onSave(item.id, item.pivot.days_between, e.target.checked ? 1 : 0)
          }
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
      </td>
    </tr>
  );
}
