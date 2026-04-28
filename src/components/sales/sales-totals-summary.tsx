"use client";

import { toDashboardStatLabelCase } from "@/helpers/sales";
import type { SalesTotalsSummaryProps } from "@/types/sales";

export function SalesTotalsSummary({ items, isLoading }: SalesTotalsSummaryProps) {
  if (isLoading) {
    return (
      <div className="mb-8 mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white px-4 py-3 md:px-5 md:py-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-12 rounded-lg bg-slate-200 md:h-9 md:w-14" />
              <div className="h-4 w-28 rounded bg-slate-100 md:h-5 md:w-32" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) return null;

  return (
    <div className="mb-8 mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item, idx) => (
        <div
          key={`${item.title}-${idx}`}
          className="flex flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left md:flex-row md:items-center md:gap-2.5 md:px-5 md:py-4"
        >
          <p className="text-2xl font-bold text-slate-900 md:text-3xl">
            {item.value ?? "—"}
          </p>
          <p className="text-xs font-semibold text-slate-600 md:text-base">
            {toDashboardStatLabelCase(item.title)}
          </p>
        </div>
      ))}
    </div>
  );
}
