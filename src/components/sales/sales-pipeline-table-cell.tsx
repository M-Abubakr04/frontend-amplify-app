"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";

import {
  salesCreditCardStatusBadgeClass,
  salesCreditCardStatusLabel,
} from "@/helpers/sales";
import {
  salesFormatPlainNumber,
  salesFormatUsd,
  salesNotePreviewText,
  salesProfileLinkInfo,
  salesSessionNotesShortPreview,
  salesStaffFieldValue,
} from "@/helpers/sales-format";
import { formatDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { SalesSessionNotesTruncatedPreview } from "@/components/sales/sales-session-notes-truncated-preview";
import type { SalesPipelineTableCellProps } from "@/types/sales";

export function SalesPipelineTableCell({
  col,
  row,
  onEditNote,
  onEditNumber,
}: SalesPipelineTableCellProps): ReactNode {
  const raw = row[col.key];
  if (col.key === "staff" || col.key === "staff_names") {
    return salesStaffFieldValue(raw);
  }
  if (col.isProfile && raw && typeof raw === "object") {
    const link = salesProfileLinkInfo(raw);
    if (!link) return "—";
    return (
      <div className="min-w-[120px] whitespace-nowrap text-sm text-slate-600">
        <Link
          href={`/profile/${link.id}/overview`}
          className="underline-offset-2 hover:text-blue-600 hover:underline"
        >
          {link.name}
        </Link>
      </div>
    );
  }
  if (col.isDate) {
    const s = typeof raw === "string" ? raw : raw == null ? "" : String(raw);
    return formatDate(s || null);
  }
  if (col.editable === "note") {
    if (col.key === "session_notes") {
      const { full, display, truncated } = salesSessionNotesShortPreview(raw);
      return (
        <div className="flex max-w-[220px] items-start justify-between gap-2">
          <SalesSessionNotesTruncatedPreview
            element="span"
            full={full}
            display={display}
            truncated={truncated}
            triggerClassName="block min-w-0 truncate text-left"
          />
          {onEditNote ? (
            <button
              type="button"
              onClick={() =>
                onEditNote(
                  row,
                  col.key,
                  col.sub ? `${col.label} ${col.sub}` : col.label,
                )
              }
              className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-600"
              aria-label="Edit note"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      );
    }
    const { full, display, truncated } = salesSessionNotesShortPreview(raw) || "—";
    return (
      <div className="flex max-w-[220px] items-start justify-between gap-2">
        <SalesSessionNotesTruncatedPreview
          element="span"
          full={full}
          display={display}
          truncated={truncated}
          triggerClassName="block min-w-0 truncate text-left"
        />
        {onEditNote ? (
          <button
            type="button"
            onClick={() =>
              onEditNote(row, col.key, col.sub ? `${col.label} ${col.sub}` : col.label)
            }
            className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-600"
            aria-label="Edit note"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    );
  }
  if (col.editable === "number") {
    const display =
      col.key === "sessions_goal"
        ? raw == null || raw === ""
          ? "—"
          : String(raw)
        : salesFormatUsd(raw);
    return (
      <div className="flex items-center justify-between gap-2">
        <span>{display}</span>
        {onEditNumber ? (
          <button
            type="button"
            onClick={() =>
              onEditNumber(
                row,
                col.key,
                col.sub ? `${col.label} ${col.sub}` : col.label,
              )
            }
            className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-600"
            aria-label="Edit value"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    );
  }
  if (col.money) return salesFormatUsd(raw);
  if (col.key === "count_checkins" || col.key === "session_duration")
    return salesFormatPlainNumber(raw);
  if (col.key === "credit_card_status") {
    const label = salesCreditCardStatusLabel(raw);
    if (!label) {
      return (
        <div className="flex justify-center">
          <span className="text-slate-500">—</span>
        </div>
      );
    }
    return (
      <div className="flex justify-center">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
            salesCreditCardStatusBadgeClass(label),
          )}
        >
          {label}
        </span>
      </div>
    );
  }
  if (typeof raw === "object" && raw != null) {
    return <span className="text-slate-500">—</span>;
  }
  if (raw == null || raw === "") return "—";
  return String(raw);
}
