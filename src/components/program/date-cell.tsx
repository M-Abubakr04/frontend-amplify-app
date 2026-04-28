"use client";

import { apiDateToInput } from "@/lib/date-utils";
import type { DateCellProps } from "@/types/programs";
import { Loader2, Calendar } from "lucide-react";

export function DateCell({
  item,
  editingDateId,
  onEditDate,
  onSaveDate,
  isSavingDate,
}: DateCellProps) {
  if (editingDateId === item.id) {
    return isSavingDate ? (
      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
    ) : (
      <div className="relative max-w-[160px]">
        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="date"
          autoFocus
          defaultValue={apiDateToInput(item.assigned_date)}
          onBlur={(e) => onSaveDate(item.id, e.target.value)}
          onChange={(e) => onSaveDate(item.id, e.target.value)}
          className="w-full rounded-lg border border-blue-400 bg-white py-1 pl-8 pr-2 text-xs outline-none ring-2 ring-blue-500/20"
        />
      </div>
    );
  }
  return (
    <button
      onClick={() => onEditDate(item.id)}
      className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs text-slate-700 transition-colors hover:bg-slate-100"
      title="Click to edit"
    >
      <Calendar className="h-3.5 w-3.5 text-slate-400" />
      {item.assigned_date ?? <span className="text-slate-400">Set date</span>}
    </button>
  );
}
