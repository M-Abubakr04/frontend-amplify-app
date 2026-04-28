"use client";

import type { ReportFilterFieldProps } from "@/types/analytics";

export function ReportFilterField({ label, children }: ReportFilterFieldProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-sm font-semibold text-slate-600">{label}:</span>
      {children}
    </div>
  );
}
