"use client";

import { Loader2 } from "lucide-react";
import { useCrmSingle } from "@/hooks/use-crm";
import type { CrmLimitsTabProps } from "@/types/crm";

export function LimitsTab({ crm, accountId }: CrmLimitsTabProps) {
  const { data, isLoading } = useCrmSingle(accountId, crm.id);
  const limits = data?.single?.limits;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const rows = [
    {
      label: "API Call Usage",
      value: limits ? `${limits.today} / ${limits.day_max}` : "—",
    },
    {
      label: "API Call Threshold",
      value: limits ? `${limits.day_max}` : "—",
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      {rows.map((row, i) => (
        <div
          key={row.label}
          className={`flex items-center justify-between px-6 py-4 ${i < rows.length - 1 ? "border-b border-slate-100" : ""}`}
        >
          <span className="text-sm font-medium text-slate-500">{row.label}</span>
          <span className="text-sm font-semibold text-slate-900">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
