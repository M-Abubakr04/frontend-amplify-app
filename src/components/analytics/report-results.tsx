"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  BarChart2,
  TableProperties,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { formatFieldValue, getGraphField } from "@/helpers/analytics";
import { ReportChart } from "@/components/analytics/report-chart";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ReportResultsProps } from "@/types/analytics";

export function ReportResults({
  fields,
  rows,
  isLoading,
  hasRun,
  isError,
  errorMessage,
  total,
  from,
  to,
  page,
  totalPages,
  perPage,
  sortField,
  sortDir,
  onPageChange,
  onPerPageChange,
  onSort,
  onRetry,
}: ReportResultsProps) {
  const [view, setView] = useState<"table" | "chart">("table");
  const isMobile = useIsMobile();
  const graphField = getGraphField(fields);
  const showChartToggle = graphField != null;

  return (
    <div className="mt-6 flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Report Details
        </span>

        <div className="flex items-center gap-2">
          {/* Chart / table toggle */}
          {showChartToggle && rows.length > 0 && (
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                title="Chart view"
                onClick={() => setView("chart")}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                  view === "chart"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <BarChart2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Table view"
                onClick={() => setView("table")}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                  view === "table"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <TableProperties className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Per-page selector */}
          {hasRun && !isLoading && !isError && rows.length > 0 && view === "table" && (
            <select
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              value={perPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
            >
              {PER_PAGE_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="min-h-[400px] flex-1">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
            <p className="animate-pulse text-sm font-medium text-slate-500">
              Running report...
            </p>
          </div>
        ) : isError ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
            <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">
                Failed to run report
              </p>
              <p className="mx-auto max-w-xs text-sm text-slate-500">
                {errorMessage || "An unexpected error occurred. Please try again."}
              </p>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                Try Again
              </button>
            )}
          </div>
        ) : !hasRun ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-blue-50 p-6 ring-8 ring-blue-50/50">
              <BarChart2 className="h-10 w-10 text-blue-300" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">Ready to run</p>
              <p className="text-sm text-slate-500">
                Set your filters above and click Run.
              </p>
            </div>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
              <BarChart2 className="h-10 w-10 text-slate-300" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">No results</p>
              <p className="text-sm text-slate-500">Try adjusting your filters.</p>
            </div>
          </div>
        ) : view === "chart" ? (
          <ReportChart fields={fields} rows={rows} />
        ) : isMobile ? (
          /* ── Mobile card layout ── */
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
            {rows.map((row, i) => {
              const [titleField, ...restFields] = fields;
              return (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  {/* Title */}
                  <p className="font-bold text-slate-900">
                    {formatFieldValue(row[titleField.key], titleField.type)}
                  </p>

                  {/* Field values */}
                  {restFields.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4">
                      {restFields.map((field) => (
                        <div key={field.key}>
                          <p className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                            {field.label}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {formatFieldValue(row[field.key], field.type)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* ── Desktop table ── */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {fields.map((field, idx) => {
                    const sortKey = field.sort_key ?? field.key;
                    const isActive = sortField === sortKey;
                    return (
                      <th
                        key={field.key}
                        onClick={() => onSort(sortKey)}
                        className={`cursor-pointer whitespace-nowrap py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50 ${
                          idx === 0 ? "pl-8 pr-6" : "px-6"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {field.label}
                          {isActive &&
                            (sortDir === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((row, i) => (
                  <tr key={i} className="group transition-all hover:bg-blue-50/30">
                    {fields.map((field, idx) => (
                      <td
                        key={field.key}
                        className={`whitespace-nowrap py-4 text-sm transition-colors ${
                          idx === 0 || field.left
                            ? "font-medium text-slate-900"
                            : "text-slate-600"
                        } ${idx === 0 ? "pl-8 pr-6" : "px-6"}`}
                      >
                        {formatFieldValue(row[field.key], field.type)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Pagination ── */}
      {!isLoading && !isError && rows.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
            <span className="font-medium text-slate-900">{to}</span> of{" "}
            <span className="font-medium text-slate-900">{total}</span> results
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
