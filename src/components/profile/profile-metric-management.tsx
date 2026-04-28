"use client";

import { useMetricDaysBetween } from "@/hooks/use-metric-days-between";
import type {
  MetricManagementCardProps,
  MetricManagementRowProps,
} from "@/types/profiles";

export function MetricManagementRow({
  item,
  onUpdate,
  isPending,
}: MetricManagementRowProps) {
  const { daysBetween, setDaysBetween, handleBlur, handleShowChange } =
    useMetricDaysBetween(item, onUpdate);
  return (
    <tr className="group transition-all hover:bg-blue-50/30">
      <td className="px-6 py-4 pl-8 font-medium text-slate-900">
        {item.category ?? "—"}
      </td>
      <td className="px-6 py-4 text-slate-600">
        {item.metric ?? item.pseudonym ?? "—"}
      </td>
      <td className="px-6 py-4">
        <input
          type="number"
          min={0}
          value={daysBetween}
          onChange={(e) => setDaysBetween(e.target.value)}
          onBlur={handleBlur}
          disabled={isPending}
          className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
        />
      </td>
      <td className="px-6 py-4 pr-6">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={!!item.is_show}
            onChange={(e) => handleShowChange(e.target.checked ? 1 : 0)}
            disabled={isPending}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
          />
          <span className="text-sm text-slate-600">Show</span>
        </label>
      </td>
    </tr>
  );
}

export function MetricManagementCard({
  item,
  onUpdate,
  isPending,
}: MetricManagementCardProps) {
  const { daysBetween, setDaysBetween, handleBlur, handleShowChange } =
    useMetricDaysBetween(item, onUpdate);
  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium lowercase text-slate-600">
          {item.category ?? "—"}
        </span>
      </div>
      <div className="mt-4">
        <h3 className="truncate font-bold text-slate-900">
          {item.metric ?? item.pseudonym ?? "—"}
        </h3>
        <div className="mt-3 space-y-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
              Days between
            </span>
            <input
              type="number"
              min={0}
              value={daysBetween}
              onChange={(e) => setDaysBetween(e.target.value)}
              onBlur={handleBlur}
              disabled={isPending}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            />
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
              Show
            </span>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={!!item.is_show}
                onChange={(e) => handleShowChange(e.target.checked ? 1 : 0)}
                disabled={isPending}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
              />
              <span className="text-sm text-slate-600">
                {item.is_show ? "Yes" : "No"}
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
