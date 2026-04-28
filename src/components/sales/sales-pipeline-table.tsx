"use client";

import { ChevronDown, Inbox } from "lucide-react";

import { salesPipelineColumnsFor } from "@/helpers/sales";
import { cn } from "@/lib/utils";
import { SortIndicator } from "@/components/ui/filter-dropdown";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SalesPipelineTableCell } from "@/components/sales/sales-pipeline-table-cell";
import type { SalesPipelineTableProps } from "@/types/sales";

export type { SalesPipelineTableProps } from "@/types/sales";

export function SalesPipelineTable({
  kind,
  rows,
  isLoading,
  suppressLoadingEmpty,
  onEditNote,
  onEditNumber,
  sortField = "",
  sortDirection = "asc",
  onSort,
}: SalesPipelineTableProps) {
  const columns = salesPipelineColumnsFor(kind);

  if (!suppressLoadingEmpty && isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 py-20">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
        <p className="animate-pulse text-sm font-medium text-slate-500">Loading…</p>
      </div>
    );
  }

  if (!suppressLoadingEmpty && rows.length === 0) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
          <Inbox className="h-10 w-10 text-slate-300" aria-hidden />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">No data</h3>
          <p className="mx-auto max-w-md text-sm text-slate-500">
            Adjust month, group, or staff filters, or search — the list is empty for
            this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              {columns.map((c) => {
                const sf = c.sortField;
                const sortable = Boolean(sf && onSort);
                const fieldForSort = sf as string;
                return (
                  <th
                    key={c.key}
                    className={cn(
                      "whitespace-nowrap px-6 py-4 font-semibold text-slate-600",
                      c.key === "credit_card_status" && "text-center",
                      sortable &&
                        "cursor-pointer select-none transition-colors hover:bg-slate-100/60",
                    )}
                    onClick={sortable ? () => onSort?.(fieldForSort) : undefined}
                    onKeyDown={
                      sortable
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSort?.(fieldForSort);
                            }
                          }
                        : undefined
                    }
                    tabIndex={sortable ? 0 : undefined}
                    role={sortable ? "button" : undefined}
                  >
                    {c.key === "credit_card_status" ? (
                      <div className="flex items-center justify-center gap-1">
                        <span>{c.label}</span>
                        {sortable ? (
                          <SortIndicator
                            field={fieldForSort}
                            sort={sortField}
                            sortBy={sortDirection}
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-slate-400"
                            aria-hidden
                          />
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span>{c.label}</span>
                          {sortable ? (
                            <SortIndicator
                              field={fieldForSort}
                              sort={sortField}
                              sortBy={sortDirection}
                            />
                          ) : null}
                        </div>
                        {c.sub ? (
                          <span className="text-sm font-semibold text-slate-600">
                            {c.sub}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const profile = row.profile as { id?: number } | undefined;
              const rk = profile?.id ?? (row as { id?: number }).id ?? idx;
              return (
                <tr
                  key={String(rk) + String(idx)}
                  className="border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50/50"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "max-w-[260px] px-6 py-4 text-slate-700",
                        col.key === "credit_card_status"
                          ? "align-middle text-center"
                          : "align-top",
                      )}
                    >
                      <SalesPipelineTableCell
                        col={col}
                        row={row}
                        onEditNote={onEditNote}
                        onEditNumber={onEditNumber}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}
