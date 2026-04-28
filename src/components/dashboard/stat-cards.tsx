"use client";

import { STAT_CARD_CONFIGS } from "@/helpers/dashboard";
import type { DashboardStatCardsProps } from "@/types/dashboard";

export function DashboardStatCards({
  tsData,
  esData,
  isLoading = false,
}: DashboardStatCardsProps) {
  if (isLoading) {
    return (
      <div className="mb-8 grid grid-cols-2 gap-4 px-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`dashboard-stat-skeleton-${i}`}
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

  return (
    <div className="mb-8 grid grid-cols-2 gap-4 px-2 lg:grid-cols-4">
      {STAT_CARD_CONFIGS.map((card) => {
        const value = card.getValue(tsData, esData);
        return (
          <div
            key={card.label}
            className="flex flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 md:flex-row md:items-center md:gap-2.5 md:px-5 md:py-4"
          >
            <p className="text-2xl font-bold text-slate-900 md:text-3xl">
              {value ?? "—"}
            </p>
            <p className="text-xs font-semibold text-slate-600 md:text-base">
              {card.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}
