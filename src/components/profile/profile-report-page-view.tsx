"use client";

import { useParams } from "next/navigation";
import { useState, useCallback } from "react";
import { useProfileReportList, fetchReportPdf } from "@/hooks/use-report";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  LayoutGrid as GridIcon,
  List as ListIcon,
  Printer,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ReportItem, ReportSortColumn } from "@/types/report";

export function ProfileIdReportPageView() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;
  const isMobile = useIsMobile();

  const [sortCol, setSortCol] = useState<ReportSortColumn | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [search, setSearch] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const perPage = 10;
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);

  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const { data, isLoading, isError, refetch } = useProfileReportList(
    profileId,
    sortCol ?? "",
    sortDir,
  );

  const rawItems: ReportItem[] = data?.data?.value ?? [];
  const searchTrimmed = search.trim().toLowerCase();
  const filteredItems = searchTrimmed
    ? rawItems.filter(
        (i) =>
          i.name.toLowerCase().includes(searchTrimmed) ||
          i.category.toLowerCase().includes(searchTrimmed),
      )
    : rawItems;
  const total = filteredItems.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, lastPage);
  const from = total === 0 ? 0 : (safePage - 1) * perPage + 1;
  const to = Math.min(safePage * perPage, total);
  const items = filteredItems.slice((safePage - 1) * perPage, safePage * perPage);

  const handleSortCol = (col: ReportSortColumn) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(1);
    setSelectedMetrics([]);
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    setSelectedMetrics([]);
  };

  const toggleSelection = (metric: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric],
    );
  };
  const selectAllOnPage = () => setSelectedMetrics(items.map((i) => i.metric));
  const clearSelection = () => setSelectedMetrics([]);
  const isSelected = (metric: string) => selectedMetrics.includes(metric);
  const isAllPageSelected =
    items.length > 0 && items.every((i) => selectedMetrics.includes(i.metric));

  const openPdf = useCallback(
    async (metric: string) => {
      if (!profileId) return;
      setPdfLoading(true);
      const path = await fetchReportPdf(profileId, metric);
      setPdfLoading(false);
      if (path) {
        window.open(path, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Unable to generate PDF. Please try again.");
      }
    },
    [profileId],
  );

  const openPdfBulk = useCallback(async () => {
    if (!profileId || selectedMetrics.length === 0) return;
    setPdfLoading(true);
    const path = await fetchReportPdf(profileId, selectedMetrics.join(","));
    setPdfLoading(false);
    if (path) {
      window.open(path, "_blank", "noopener,noreferrer");
    } else {
      toast.error("Unable to generate PDF. Please try again.");
    }
    clearSelection();
  }, [profileId, selectedMetrics]);

  return (
    <div className="flex flex-1 flex-col p-4 lg:p-6">
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* ── Header ── */}
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
          <h2 className="text-base font-semibold text-slate-900">Reports</h2>
          <div className="flex items-center gap-3">
            <div className="group relative h-10 w-full sm:w-52 md:w-64">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
              </div>
              <input
                type="search"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search reports..."
                className="h-full w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-slate-400 hover:bg-slate-100 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:ring-offset-0"
              />
            </div>
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Table view"
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Grid view"
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="min-h-100 flex-1">
          {isLoading ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
              <div className="relative">
                <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
              <p className="animate-pulse text-sm font-medium text-slate-500">
                Loading reports…
              </p>
            </div>
          ) : isError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
              <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Unable to load reports
                </h3>
                <p className="mx-auto max-w-xs text-sm text-slate-500">
                  Something went wrong. Please try again.
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
              >
                Try Again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
              <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                <FileText className="h-10 w-10 text-slate-300" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  {searchTrimmed ? "No reports found" : "No reports yet"}
                </h3>
                <p className="text-sm text-slate-500">
                  {searchTrimmed
                    ? "No results match your search. Try a different query."
                    : "You do not have saved reports. Create your report now."}
                </p>
              </div>
              {searchTrimmed && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : effectiveViewMode === "list" ? (
            /* ── List view ── */
            <div className="overflow-x-auto">
              {selectedMetrics.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">
                    {selectedMetrics.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={openPdfBulk}
                    disabled={pdfLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4" />
                    Print PDF
                  </button>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                  >
                    Clear selection
                  </button>
                </div>
              )}
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    <th className="w-10 px-2 py-4 pl-4">
                      <button
                        type="button"
                        onClick={() =>
                          isAllPageSelected ? clearSelection() : selectAllOnPage()
                        }
                        className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                        aria-label={isAllPageSelected ? "Deselect all" : "Select all"}
                      >
                        {isAllPageSelected ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>
                    </th>
                    <th
                      className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                      onClick={() => handleSortCol("category")}
                    >
                      <div className="flex items-center gap-2">
                        Category
                        {sortCol === "category" &&
                          (sortDir === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-blue-500" />
                          ))}
                      </div>
                    </th>
                    <th
                      className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                      onClick={() => handleSortCol("name")}
                    >
                      <div className="flex items-center gap-2">
                        Report Name
                        {sortCol === "name" &&
                          (sortDir === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-blue-500" />
                          ))}
                      </div>
                    </th>
                    <th
                      className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                      onClick={() => handleSortCol("test_date")}
                    >
                      <div className="flex items-center gap-2">
                        Last Test Date
                        {sortCol === "test_date" &&
                          (sortDir === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-blue-500" />
                          ))}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-right font-semibold text-slate-600" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {items.map((item, idx) => (
                    <tr
                      key={item.metric}
                      className={`group transition-all hover:bg-blue-50/30 ${isSelected(item.metric) ? "bg-blue-50/40" : ""}`}
                      style={{ animationDelay: `${idx * 30}ms` }}
                    >
                      <td className="w-10 px-2 py-4 pl-4">
                        <button
                          type="button"
                          onClick={() => toggleSelection(item.metric)}
                          className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                          aria-label={isSelected(item.metric) ? "Deselect" : "Select"}
                        >
                          {isSelected(item.metric) ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : null}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {item.category || "—"}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 transition-colors group-hover:text-blue-600">
                        {item.name || "—"}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                        {item.test_date || "—"}
                      </td>
                      <td className="px-6 py-4 pr-6 text-right">
                        <div className="flex translate-x-1 transform items-center justify-end opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openPdf(item.metric);
                            }}
                            disabled={pdfLoading}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                            title="Open PDF"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* ── Grid view ── */
            <div className="flex flex-col gap-4 p-4">
              {selectedMetrics.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-blue-50/80 px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">
                    {selectedMetrics.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={openPdfBulk}
                    disabled={pdfLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4" />
                    Print PDF
                  </button>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                  >
                    Clear selection
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((item, idx) => (
                  <div
                    key={item.metric}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSelection(item.metric)}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                        aria-label={isSelected(item.metric) ? "Deselect" : "Select"}
                      >
                        {isSelected(item.metric) ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : null}
                      </button>
                      <h3 className="flex-1 truncate font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                        {item.name || "—"}
                      </h3>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {item.category || "Report"}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase text-slate-400">
                          Last Test
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.test_date || "—"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPdf(item.metric);
                          }}
                          disabled={pdfLoading}
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                          title="Open PDF"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
              <span className="font-medium text-slate-900">{to}</span> of{" "}
              <span className="font-medium text-slate-900">{total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  clearSelection();
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={safePage >= lastPage}
                onClick={() => {
                  setPage((p) => Math.min(lastPage, p + 1));
                  clearSelection();
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
