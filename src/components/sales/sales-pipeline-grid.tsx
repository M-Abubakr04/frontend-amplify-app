"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";

import {
  salesCreditCardStatusBadgeClass,
  salesCreditCardStatusLabel,
} from "@/helpers/sales";
import {
  salesFormatUsd,
  salesNotePreviewText,
  salesProfileIdName,
  salesSessionNotesShortPreview,
  salesStaffDisplayLabel,
} from "@/helpers/sales-format";
import { formatDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { SalesSessionNotesTruncatedPreview } from "@/components/sales/sales-session-notes-truncated-preview";
import { SalesPipelineField } from "@/components/sales/sales-pipeline-field";
import type { SalesPipelineGridProps } from "@/types/sales";

export type { SalesPipelineGridProps } from "@/types/sales";

export function SalesPipelineGrid({
  kind,
  rows,
  onEditNote,
  onEditNumber,
}: SalesPipelineGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {rows.map((row, idx) => {
        const profile = salesProfileIdName(row);
        const rk = profile?.id ?? (row as { id?: number }).id ?? idx;
        const sessionNotesPreview = salesSessionNotesShortPreview(row.session_notes);
        const leadNotesPreview = salesSessionNotesShortPreview(row.lead_note);
        const opportunityNotesPreview = salesSessionNotesShortPreview(
          row.opportunity_note,
        );
        return (
          <div
            key={`${String(rk)}-${idx}`}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
          >
            <div className="space-y-3">
              <SalesPipelineField label="Staff" value={salesStaffDisplayLabel(row)} />
              <div>
                <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                  Profile
                </p>
                {profile ? (
                  <Link
                    href={`/profile/${profile.id}/overview`}
                    className="mt-0.5 block truncate text-sm text-slate-600 underline-offset-2 hover:text-blue-600 hover:underline"
                  >
                    {profile.name}
                  </Link>
                ) : (
                  <span className="text-sm text-slate-500">—</span>
                )}
              </div>
              {kind === "leads" ? (
                <>
                  <SalesPipelineField
                    label="Product Name"
                    value={String(row.product_name ?? "—")}
                  />
                  <SalesPipelineField
                    label="Purchased Date"
                    value={formatDate(
                      typeof row.purchase_date === "string" ? row.purchase_date : null,
                    )}
                  />
                  <SalesPipelineField
                    label="Amount"
                    value={salesFormatUsd(row.exp_package_amount)}
                  />
                  <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                        Lead Note
                      </p>
                      <SalesSessionNotesTruncatedPreview
                        element="p"
                        full={leadNotesPreview.full}
                        display={leadNotesPreview.display}
                        truncated={leadNotesPreview.truncated}
                        triggerClassName="mt-0.5 truncate text-xs text-slate-600"
                      />
                    </div>
                    {onEditNote ? (
                      <button
                        type="button"
                        onClick={() => onEditNote(row, "lead_note", "Lead Note")}
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        aria-label="Edit lead note"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
              {kind === "sessions" ? (
                <>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <SalesPipelineField
                      label="Sessions Goal"
                      value={String(row.sessions_goal ?? "—")}
                    />
                    {onEditNumber ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEditNumber(row, "sessions_goal", "Sessions Goal")
                        }
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        aria-label="Edit sessions goal"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                  <SalesPipelineField
                    label="Sessions Completed"
                    value={String(row.sessions_completed ?? "—")}
                  />
                  <SalesPipelineField
                    label="Sessions Remaining"
                    value={String(row.sessions_remaining ?? "—")}
                  />
                  <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                        Session Notes
                      </p>
                      <SalesSessionNotesTruncatedPreview
                        element="p"
                        full={sessionNotesPreview.full}
                        display={sessionNotesPreview.display}
                        truncated={sessionNotesPreview.truncated}
                        triggerClassName="mt-0.5 truncate text-xs text-slate-600"
                      />
                    </div>
                    {onEditNote ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEditNote(row, "session_notes", "Session Notes")
                        }
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        aria-label="Edit session notes"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
              {kind === "opportunities" ? (
                <>
                  <SalesPipelineField
                    label="Opportunity Status"
                    value={String(row.opportunity_status ?? "—")}
                  />
                  <div>
                    <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                      Credit Card Status
                    </p>
                    {(() => {
                      const label = salesCreditCardStatusLabel(row.credit_card_status);
                      if (!label) {
                        return <p className="mt-0.5 text-sm text-slate-500">—</p>;
                      }
                      return (
                        <div className="mt-2 flex justify-start">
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
                    })()}
                  </div>
                  <SalesPipelineField
                    label="Expected Purchase Date"
                    value={formatDate(
                      typeof row.purchase_date === "string" ? row.purchase_date : null,
                    )}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <SalesPipelineField
                      label="Expected Amount"
                      value={salesFormatUsd(row.exp_package_amount)}
                    />
                    {onEditNumber ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEditNumber(row, "exp_package_amount", "Expected Amount")
                        }
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        aria-label="Edit expected amount"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                        Opportunity Notes
                      </p>
                      <SalesSessionNotesTruncatedPreview
                        element="p"
                        full={opportunityNotesPreview.full}
                        display={opportunityNotesPreview.display}
                        truncated={opportunityNotesPreview.truncated}
                        triggerClassName="mt-0.5 truncate text-xs text-slate-600"
                      />
                    </div>
                    {onEditNote ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEditNote(row, "opportunity_note", "Opportunity Notes")
                        }
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        aria-label="Edit opportunity notes"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
