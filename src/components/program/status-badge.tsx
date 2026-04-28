"use client";

import type { StatusBadgeProps } from "@/types/programs";

export function StatusBadge({ completed }: StatusBadgeProps) {
  return completed ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Complete
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
      <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Incomplete
    </span>
  );
}
