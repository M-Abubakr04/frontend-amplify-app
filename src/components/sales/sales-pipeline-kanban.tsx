"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";

import { formatDate } from "@/lib/date-utils";
import {
  salesBucketLeadsKanbanColumns,
  salesFormatUsd,
  salesNotePreviewText,
  salesProfileIdName,
  salesSessionNotesShortPreview,
  salesStaffDisplayLabel,
} from "@/helpers/sales-format";
import {
  type SalesPipelineKanbanProps,
  SALES_LEADS_KANBAN_COLUMN_STYLES,
} from "@/types/sales";
import { SalesSessionNotesTruncatedPreview } from "./sales-session-notes-truncated-preview";

export type { SalesPipelineKanbanProps } from "@/types/sales";

export function SalesPipelineKanban({ rows, onEditNote }: SalesPipelineKanbanProps) {
  const columns = salesBucketLeadsKanbanColumns(rows);
  // FUTURE (with Unscheduled): columns.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"
  const gridCols = "lg:grid-cols-3";

  return (
    <div className="h-full p-4">
      <div className={`grid h-full grid-cols-1 items-start gap-4 ${gridCols}`}>
        {columns.map((col) => {
          const styles = SALES_LEADS_KANBAN_COLUMN_STYLES[col.id];
          return (
            <section
              key={col.id}
              className={`flex h-full min-h-[460px] min-w-0 flex-col rounded-2xl border p-3 ${styles.bg}`}
            >
              <header
                className={`mb-3 flex items-center justify-between rounded-xl border px-3 py-2 shadow-sm ${styles.headerBg}`}
              >
                <h3 className="text-sm font-semibold text-slate-800">{col.title}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles.badge}`}
                >
                  {col.rows.length}
                </span>
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {col.rows.length === 0 ? (
                  <div
                    className={`rounded-xl border border-dashed px-3 py-8 text-center text-xs text-slate-500 ${styles.empty}`}
                  >
                    No leads in this stage
                  </div>
                ) : (
                  col.rows.map((row, idx) => {
                    const profile = salesProfileIdName(row);
                    const profileId = profile?.id ?? (row as { id?: number }).id ?? idx;
                    const leadNotesPreview = salesSessionNotesShortPreview(
                      row.lead_note,
                    );
                    return (
                      <article
                        key={`${col.id}-${String(profileId)}-${idx}`}
                        className={`rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${styles.border}`}
                      >
                        <p className="truncate text-[11px] font-semibold tracking-wide text-slate-500">
                          {salesStaffDisplayLabel(row)}
                        </p>
                        {profile ? (
                          <Link
                            href={`/profile/${profile.id}/overview`}
                            className="mt-1 block truncate text-sm font-semibold text-slate-700 underline-offset-2 hover:text-blue-600 hover:underline"
                          >
                            {profile.name}
                          </Link>
                        ) : (
                          <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                            —
                          </p>
                        )}

                        <div className="mt-3 flex items-start justify-between gap-2 border-t border-slate-100 pt-3">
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
                              title="Edit lead note"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                          <div>
                            <p className="text-slate-500">Scheduled Date</p>
                            <p className="font-medium text-slate-700">
                              {formatDate(
                                typeof row.scheduled_date === "string"
                                  ? row.scheduled_date
                                  : null,
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Attended Date</p>
                            <p className="font-medium text-slate-700">
                              {formatDate(
                                typeof row.attended_date === "string"
                                  ? row.attended_date
                                  : null,
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Purchased Date</p>
                            <p className="font-medium text-slate-700">
                              {formatDate(
                                typeof row.purchase_date === "string"
                                  ? row.purchase_date
                                  : null,
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Amount</p>
                            <p className="font-medium text-slate-700">
                              {salesFormatUsd(row.exp_package_amount)}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
