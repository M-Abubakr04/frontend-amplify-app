"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Filter,
  AlertCircle,
  LayoutGrid as GridIcon,
  List as ListIcon,
  FileText,
  CalendarDays,
} from "lucide-react";
import { useActivityLogs } from "@/hooks/use-crm";
import {
  ACTIVITY_TYPE_OPTIONS,
  CRM_TABLE_PAGE_SIZES,
  crmActivityDefaultDateFrom,
  crmActivityDefaultDateTo,
} from "@/helpers/crm";
import { formatDate } from "@/lib/date-utils";
import { ActivityLogModal } from "./activity-log-modal";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { CrmActivityTabProps, ActivityParams } from "@/types/crm";
import type { ViewMode } from "@/types/components/common";

export function ActivityTab({ crm, accountId }: CrmActivityTabProps) {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [params, setParams] = useState<ActivityParams>({
    page: 1,
    limit: 10,
    search: "",
    type: "",
    date_from: crmActivityDefaultDateFrom(),
    date_to: crmActivityDefaultDateTo(),
  });
  const [searchInput, setSearchInput] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);

  const [typeFilterOpen, setTypeFilterOpen] = useState(false);
  const typeFilterRef = useRef<HTMLDivElement>(null);

  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const dateFilterRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, refetch } = useActivityLogs(
    accountId,
    crm.id,
    params,
  );
  const logs = data?.list ?? [];
  const pagination = data?.pagination;
  const lastPage = pagination?.last_page ?? 1;
  const total = pagination?.total ?? logs.length;
  const from = total === 0 ? 0 : (params.page - 1) * params.limit + 1;
  const to = Math.min(params.page * params.limit, total);
  const canPrev = params.page > 1;
  const canNext = params.page < lastPage;

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setParams((p) => ({ ...p, search: value, page: 1 }));
    }, 500);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (!typeFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (typeFilterRef.current?.contains(e.target as Node)) return;
      setTypeFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [typeFilterOpen]);

  useEffect(() => {
    if (!dateFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (dateFilterRef.current?.contains(e.target as Node)) return;
      setDateFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [dateFilterOpen]);

  const handleShowData = (logId: number) => {
    setSelectedLogId(logId);
    setLogModalOpen(true);
  };

  const selectedTypeLabel =
    ACTIVITY_TYPE_OPTIONS.find((o) => o.value === params.type)?.label ?? "All Types";

  const hasDateFilter = !!(params.date_from || params.date_to);
  const dateFilterLabel = hasDateFilter
    ? params.date_from && params.date_to
      ? `${formatDate(params.date_from)} – ${formatDate(params.date_to)}`
      : params.date_from
        ? `From ${formatDate(params.date_from)}`
        : `To ${formatDate(params.date_to!)}`
    : "Date Range";

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 xl:flex-row xl:items-center xl:justify-between lg:px-6 lg:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap xl:shrink-0 w-full">
          {/* Type filter dropdown */}
          <div ref={typeFilterRef} className="relative">
            <button
              type="button"
              onClick={() => setTypeFilterOpen((o) => !o)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                params.type
                  ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                  : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
              }`}
            >
              <Filter className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-[140px]">{selectedTypeLabel}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${typeFilterOpen ? "rotate-180" : ""}`}
              />
            </button>
            {typeFilterOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] max-w-xs overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Filter by type
                  </p>
                </div>
                <div className="max-h-56 overflow-y-auto py-1">
                  {ACTIVITY_TYPE_OPTIONS.map((opt) => {
                    const isActive =
                      opt.value === "" ? !params.type : params.type === opt.value;
                    return (
                      <button
                        key={opt.value || "all"}
                        type="button"
                        onClick={() => {
                          setParams((p) => ({ ...p, type: opt.value, page: 1 }));
                          setTypeFilterOpen(false);
                        }}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                            isActive
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          {isActive ? (
                            <svg
                              className="h-3 w-3"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={3}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          ) : null}
                        </span>
                        <span className="truncate font-medium text-slate-700">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {params.type && (
                  <div className="border-t border-slate-100 px-2 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        setParams((p) => ({ ...p, type: "", page: 1 }));
                        setTypeFilterOpen(false);
                      }}
                      className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                    >
                      Clear filter
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Date range filter dropdown */}
          <div ref={dateFilterRef} className="relative">
            <button
              type="button"
              onClick={() => setDateFilterOpen((o) => !o)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                hasDateFilter
                  ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                  : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
              }`}
            >
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span className="max-w-48 truncate">{dateFilterLabel}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${dateFilterOpen ? "rotate-180" : ""}`}
              />
            </button>
            {dateFilterOpen && (
              <div
                role="dialog"
                aria-label="Date range filter"
                className="absolute left-0 top-full z-50 mt-2 min-w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
              >
                <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Date range
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Show activity within this range
                  </p>
                </div>
                <div className="space-y-3 p-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      From
                    </label>
                    <input
                      type="date"
                      value={params.date_from || ""}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, date_from: e.target.value, page: 1 }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      To
                    </label>
                    <input
                      type="date"
                      value={params.date_to || ""}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, date_to: e.target.value, page: 1 }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
                <div className="border-t border-slate-100 px-2 py-2">
                  {hasDateFilter ? (
                    <button
                      type="button"
                      onClick={() => {
                        setParams((p) => ({
                          ...p,
                          date_from: "",
                          date_to: "",
                          page: 1,
                        }));
                        setDateFilterOpen(false);
                      }}
                      className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                    >
                      Clear dates
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDateFilterOpen(false)}
                      className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="group relative w-full sm:w-64 md:w-80">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
            </div>
            <input
              type="text"
              placeholder="Search…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          {/* View toggle + per page */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Table view"
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Grid view"
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
            <select
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              value={params.limit}
              onChange={(e) =>
                setParams((p) => ({ ...p, limit: Number(e.target.value), page: 1 }))
              }
            >
              {CRM_TABLE_PAGE_SIZES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="min-h-[400px] flex-1">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
            <p className="animate-pulse text-sm font-medium text-slate-500">
              Loading activity…
            </p>
          </div>
        ) : isError ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
            <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                Unable to load data
              </h3>
              <p className="mx-auto max-w-xs text-sm text-slate-500">
                We couldn&apos;t connect to the server. Please check your internet
                connection.
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
            >
              Try Again
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
              <FileText className="h-10 w-10 text-slate-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                No activity found
              </h3>
              <p className="text-sm text-slate-500">
                No activity data matching your criteria.
              </p>
            </div>
            <button
              onClick={() => {
                setSearchInput("");
                setParams({
                  page: 1,
                  limit: 10,
                  search: "",
                  type: "",
                  date_from: "",
                  date_to: "",
                });
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>
        ) : effectiveViewMode === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-6 py-4 font-semibold text-slate-600">ID</th>
                  <th className="px-6 py-4 font-semibold text-slate-600">Date</th>
                  <th className="px-6 py-4 font-semibold text-slate-600">Type</th>
                  <th className="px-6 py-4 font-semibold text-slate-600">Sync Type</th>
                  <th className="px-6 py-4 font-semibold text-slate-600">Action</th>
                  <th className="px-6 py-4 font-semibold text-slate-600">User</th>
                  <th className="px-6 py-4 text-right font-semibold text-slate-600" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {logs.map((log, idx) => (
                  <tr
                    key={log.id}
                    className="group transition-all hover:bg-blue-50/30"
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      #{log.id}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex h-6 items-center rounded-full bg-slate-100 px-2.5 text-[11px] font-semibold capitalize text-slate-700">
                        {log.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {log.sync_type ? (
                        <span className="inline-flex h-6 items-center rounded-full bg-blue-50 px-2.5 text-[11px] font-semibold capitalize text-blue-700">
                          {log.sync_type}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-slate-900 capitalize">
                        {log.action || "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {log.user || "—"}
                    </td>
                    <td className="px-6 py-4 pr-6 text-right">
                      <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleShowData(log.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                          title="Show Data"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {logs.map((log, idx) => (
              <div
                key={log.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-medium text-slate-500">#{log.id}</span>
                  <span className="inline-flex h-6 items-center rounded-full bg-slate-100 px-2.5 text-[11px] font-semibold capitalize text-slate-700">
                    {log.type}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    {formatDate(log.created_at)}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {log.sync_type ? (
                      <span className="inline-flex h-5 items-center rounded-full bg-blue-50 px-2 text-[10px] font-semibold capitalize text-blue-700">
                        {log.sync_type}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                    <span className="inline-flex h-5 items-center rounded-full bg-slate-100 px-2 text-[10px] font-semibold capitalize text-slate-600">
                      {log.action || "—"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {log.user || "No user"}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-4">
                  <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleShowData(log.id)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                      title="Show Data"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {logs.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
            <span className="font-medium text-slate-900">{to}</span> of{" "}
            <span className="font-medium text-slate-900">{total}</span> results
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={!canPrev}
              onClick={() => canPrev && setParams((p) => ({ ...p, page: p.page - 1 }))}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={!canNext}
              onClick={() => canNext && setParams((p) => ({ ...p, page: p.page + 1 }))}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ActivityLogModal
        open={logModalOpen}
        onOpenChange={setLogModalOpen}
        logId={selectedLogId}
        crm={crm}
        accountId={accountId}
      />
    </div>
  );
}
