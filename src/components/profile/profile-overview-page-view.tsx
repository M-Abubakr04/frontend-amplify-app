"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  useProfileGallery,
  useProfileChecklist,
  useHighPriorityMetrics,
  useCircumferences,
} from "@/hooks/use-profile-detail";
import {
  useActiveMetrics,
  useMetricGraphData,
  useRecentMetrics,
  useDeleteTestings,
} from "@/hooks/use-metrics";
import type { HighPriorityMetricItem, CircumferenceItem } from "@/types/profiles";
import type {
  ActiveMetricItem,
  ActiveMetricChild,
  GraphMetricEntry,
} from "@/types/metrics";
import {
  Loader2,
  ImageIcon,
  CheckSquare,
  Check,
  X,
  Ruler,
  AlertTriangle,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  BookOpen,
  BarChart2,
  List as ListIcon,
  LayoutGrid as GridIcon,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import { todayStr, inputDateToApi, apiDateToInput } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { MetricLineChart } from "@/components/metrics/metric-line-chart";
import { MetricFormModal } from "@/components/metrics/metric-form-modal";
import { GoalUpdateModal } from "@/components/metrics/goal-update-modal";
import { GoalFormModal } from "@/components/metrics/goal-form-modal";
import { ProtocolModal } from "@/components/metrics/protocol-modal";
import { DeleteConfirmModal } from "@/components/metrics/delete-confirm-modal";
import { CategoryNav } from "@/components/metrics/category-nav";
import { CalculationSelector } from "@/components/metrics/calculation-selector";
import { ProgressPhotoSlot } from "@/components/overview/progress-photo-slot";
import { ProgressPhotoUploadModal } from "@/components/overview/progress-photo-upload-modal";

// ── Main page ─────────────────────────────────────────────────────────────────

export function ProfileIdOverviewPageView() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;
  const isMobile = useIsMobile();

  // ── Non-metrics data ──────────────────────────────────────────────────────
  const { data: progressPhotos, isLoading: photosLoading } = useProfileGallery(
    profileId,
    { isProgress: true },
  );
  const { data: checklist, isLoading: checklistLoading } =
    useProfileChecklist(profileId);
  const { data: highPriority = [], isLoading: highPriorityLoading } =
    useHighPriorityMetrics(profileId);
  const { data: circumferencesData, isLoading: circumferencesLoading } =
    useCircumferences(profileId);

  // ── Progress photo upload ─────────────────────────────────────────────────
  const [uploadPhotoOpen, setUploadPhotoOpen] = useState(false);

  // ── Metrics nav state ─────────────────────────────────────────────────────
  const [menu, setMenu] = useState<ActiveMetricItem[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [activeMetricIdx, setActiveMetricIdx] = useState<[number, number]>([0, 0]);
  const [metric, setMetric] = useState<string | null>(null);
  const [metricLabel, setMetricLabel] = useState("");
  const [calculationMetric, setCalculationMetric] = useState<string | null>(null);

  const activeSubChild: ActiveMetricChild[] | undefined = useMemo(() => {
    const [mi, ci] = activeMetricIdx;
    if (mi < 0 || ci < 0) return undefined;
    return menu[mi]?.childs?.[ci]?.childs;
  }, [menu, activeMetricIdx]);

  const effectiveMetric = calculationMetric ?? metric;

  // ── View + date range ────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [tableViewMode, setTableViewMode] = useState<"list" | "grid">("list");
  const effectiveTableViewMode = isMobile ? "grid" : tableViewMode;
  const [startDate, setStartDate] = useState("01/01/2020");
  const [endDate, setEndDate] = useState(todayStr());

  // ── Table state ──────────────────────────────────────────────────────────
  const [sort, setSort] = useState<"date" | "result">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // ── Secondary table view modes ────────────────────────────────────────────
  const [recentViewMode, setRecentViewMode] = useState<"table" | "grid">("table");
  const [comparisonViewMode, setComparisonViewMode] = useState<"table" | "grid">(
    "table",
  );
  const [highPriorityViewMode, setHighPriorityViewMode] = useState<"table" | "grid">(
    "table",
  );
  const effectiveRecentView = isMobile ? "grid" : recentViewMode;
  const effectiveComparisonView = isMobile ? "grid" : comparisonViewMode;
  const effectiveHighPriorityView = isMobile ? "grid" : highPriorityViewMode;

  // ── Toolbar dropdown state ────────────────────────────────────────────────
  const [addDropdownOpen, setAddDropdownOpen] = useState(false);
  const [updateDropdownOpen, setUpdateDropdownOpen] = useState(false);
  const addDropdownRef = useRef<HTMLDivElement>(null);
  const updateDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (addDropdownRef.current && !addDropdownRef.current.contains(e.target as Node))
        setAddDropdownOpen(false);
      if (
        updateDropdownRef.current &&
        !updateDropdownRef.current.contains(e.target as Node)
      )
        setUpdateDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Modal state ──────────────────────────────────────────────────────────
  const [addMetricOpen, setAddMetricOpen] = useState(false);
  const [editMetricOpen, setEditMetricOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [addGoalOpen, setAddGoalOpen] = useState(false);
  const [updateGoalOpen, setUpdateGoalOpen] = useState(false);
  const [protocolOpen, setProtocolOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // ── Data ─────────────────────────────────────────────────────────────────
  const { data: activeMetrics, isLoading: menuLoading } = useActiveMetrics(profileId);

  const { data: graphData, isLoading: graphLoading } = useMetricGraphData(
    profileId,
    effectiveMetric ? { startDate, endDate, metric: effectiveMetric } : null,
  );

  const { data: recentData } = useRecentMetrics(profileId, effectiveMetric);
  const deleteMutation = useDeleteTestings(profileId);

  // Seed menu on load
  useEffect(() => {
    if (!activeMetrics || activeMetrics.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenu(activeMetrics);
    const first = activeMetrics[0];
    setActiveCategory(first.category);
    const firstMetric = first.metric || first.childs?.[0]?.metric || "";
    setMetric(firstMetric);
    setMetricLabel(first.childs?.[0]?.label ?? first.label);
    setActiveMetricIdx([0, first.childs ? 0 : -1]);
    if (first.childs?.[0]?.childs?.length) {
      setCalculationMetric(first.childs[0].childs[0].metric);
    }
  }, [activeMetrics]);

  // Reset calculation when metric changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCalculationMetric(null);
    setSelectedIds([]);
    setPage(1);
  }, [metric]);

  const handleCategorySelect = (
    item: ActiveMetricItem,
    childIdx: number,
    category: string,
    selectedMetric: string,
  ) => {
    setActiveCategory(category);
    const itemIdx = menu.findIndex((m) => m.category === category);
    setActiveMetricIdx([itemIdx, childIdx]);
    setMetric(selectedMetric);
    const child = childIdx >= 0 ? item.childs?.[childIdx] : undefined;
    setMetricLabel(child?.label ?? item.label);
    if (child?.childs?.length) {
      setCalculationMetric(child.childs[0].metric);
    } else {
      setCalculationMetric(null);
    }
  };

  // ── Table data ────────────────────────────────────────────────────────────
  const entries = useMemo<GraphMetricEntry[]>(
    () => graphData?.metrics ?? [],
    [graphData],
  );

  const sortedEntries = useMemo(() => {
    const copy = [...entries];
    copy.sort((a, b) => {
      let aVal: number, bVal: number;
      if (sort === "date") {
        const toNum = (d: string) => {
          const [m, day, y] = d.split("/");
          return parseInt(`${y}${m?.padStart(2, "0")}${day?.padStart(2, "0")}`);
        };
        aVal = toNum(a.date);
        bVal = toNum(b.date);
      } else {
        aVal = a.result ?? -Infinity;
        bVal = b.result ?? -Infinity;
      }
      return sortDir === "asc" ? aVal - bVal : bVal - aVal;
    });
    return copy;
  }, [entries, sort, sortDir]);

  const totalEntries = sortedEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / perPage));
  const pageEntries = sortedEntries.slice((page - 1) * perPage, page * perPage);

  const isAllSelected =
    pageEntries.length > 0 && pageEntries.every((e) => selectedIds.includes(e.id));

  const toggleSelect = (id: number) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const toggleAll = () =>
    setSelectedIds(isAllSelected ? [] : pageEntries.map((e) => e.id));

  const handleSort = (field: "date" | "result") => {
    if (sort === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSort(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleDelete = () => {
    if (!effectiveMetric || selectedIds.length === 0) return;
    deleteMutation.mutate(
      { ids: selectedIds, metric: effectiveMetric },
      {
        onSuccess: () => {
          setSelectedIds([]);
          setDeleteOpen(false);
        },
      },
    );
  };

  const handleEditOpen = () => {
    if (selectedIds.length !== 1) return;
    setEditingId(selectedIds[0]);
    setEditMetricOpen(true);
  };

  const refreshData = () => {
    // React Query will refetch automatically via invalidation in hooks
  };

  // ── Date preset ───────────────────────────────────────────────────────────
  const [datePreset, setDatePreset] = useState<
    "all" | "1Y" | "6M" | "3M" | "1M" | "custom"
  >("all");

  const applyDatePreset = (preset: typeof datePreset) => {
    setDatePreset(preset);
    if (preset === "all") {
      setStartDate("01/01/2020");
      setEndDate(todayStr());
      return;
    }
    if (preset === "custom") return;
    const now = new Date();
    const start = new Date(now);
    if (preset === "1M") start.setMonth(start.getMonth() - 1);
    else if (preset === "3M") start.setMonth(start.getMonth() - 3);
    else if (preset === "6M") start.setMonth(start.getMonth() - 6);
    else if (preset === "1Y") start.setFullYear(start.getFullYear() - 1);
    const fmt = (d: Date) =>
      `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
    setStartDate(fmt(start));
    setEndDate(fmt(now));
  };

  const handleStartDate = (val: string) => {
    setDatePreset("custom");
    setStartDate(inputDateToApi(val));
  };
  const handleEndDate = (val: string) => {
    setDatePreset("custom");
    setEndDate(inputDateToApi(val));
  };

  // ── Overview-specific derived data ────────────────────────────────────────
  const photos = useMemo(
    () => (Array.isArray(progressPhotos) ? progressPhotos : []),
    [progressPhotos],
  );
  const checklistItems = Array.isArray(checklist) ? checklist : [];
  const circumferences = circumferencesData?.circumferences ?? [];
  const gender = circumferencesData?.gender ?? "";

  const comparisonPhotos = useMemo(() => {
    if (photos.length >= 2) return photos.slice(0, 2);
    if (photos.length === 1) return [photos[0], { file: { path: "" }, test_date: "" }];
    return [
      { file: { path: "" }, test_date: "" },
      { file: { path: "" }, test_date: "" },
    ];
  }, [photos]);

  const findCircumference = (label: string): CircumferenceItem =>
    circumferences.find((c) => c?.label === label) ?? { value: "" };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: Progress photos | Checklist */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ImageIcon className="h-4 w-4 text-slate-400" />
              Progress Photos
            </h2>
            <button
              type="button"
              onClick={() => setUploadPhotoOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Photo
            </button>
          </div>
          {photosLoading ? (
            <div className="flex h-40 items-center justify-center text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
          ) : (
            <div className="flex gap-3">
              {comparisonPhotos.map((photo: unknown, i: number) => (
                <ProgressPhotoSlot
                  key={i}
                  item={photo as Parameters<typeof ProgressPhotoSlot>[0]["item"]}
                />
              ))}
            </div>
          )}
          {!photosLoading && photos.length > 2 && (
            <p className="mt-2 text-xs text-slate-400">
              +{photos.length - 2} more in gallery
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <CheckSquare className="h-4 w-4 text-slate-400" />
            Profile Checklist
          </h2>
          {checklistLoading ? (
            <div className="flex h-24 items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : checklistItems.length === 0 ? (
            <p className="rounded-xl bg-slate-50 py-6 text-center text-sm text-slate-400">
              No checklist items.
            </p>
          ) : (
            <ul className="space-y-2">
              {checklistItems.map((item: unknown, i: number) => {
                const it = item as {
                  title?: string;
                  message?: string;
                  value?: boolean;
                };
                const label = it?.title ?? it?.message ?? "Item";
                const done = !!it?.value;
                return (
                  <li
                    key={i}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm",
                      done
                        ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                        : "border-red-100 bg-red-50 text-red-800",
                    )}
                  >
                    <span>{label}</span>
                    {done ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-red-600" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Metrics module */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 lg:px-6">
          {menuLoading ? (
            <div className="flex items-center gap-2 text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading metrics…</span>
            </div>
          ) : menu.length === 0 ? (
            <p className="text-sm text-slate-400">No active metrics.</p>
          ) : (
            <CategoryNav
              menu={menu}
              activeCategory={activeCategory}
              activeMetricIdx={activeMetricIdx}
              onSelect={handleCategorySelect}
            />
          )}
        </div>

        {/* Metric panel */}
        {menu.length > 0 && (
          <div className="p-4 lg:p-6 space-y-5">
            {/* Panel header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{metricLabel}</h2>
                <p className="text-xs text-slate-400 uppercase tracking-wider mt-0.5">
                  {activeCategory}
                </p>
              </div>

              {/* View toggle */}
              <div className="flex items-center gap-2">
                {/* Chart | Table — always visible */}
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("chart")}
                    title="Chart view"
                    className={cn(
                      "rounded-lg p-1.5 transition-all",
                      viewMode === "chart"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600",
                    )}
                  >
                    <BarChart2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    title="Table view"
                    className={cn(
                      "rounded-lg p-1.5 transition-all",
                      viewMode === "table"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600",
                    )}
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                </div>

                {/* List | Grid sub-toggle — only in table mode, hidden on mobile */}
                {viewMode === "table" && (
                  <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => setTableViewMode("list")}
                      title="List view"
                      className={cn(
                        "rounded-lg p-1.5 transition-all",
                        tableViewMode === "list"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-400 hover:text-slate-600",
                      )}
                    >
                      <ListIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableViewMode("grid")}
                      title="Card view"
                      className={cn(
                        "rounded-lg p-1.5 transition-all",
                        tableViewMode === "grid"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-400 hover:text-slate-600",
                      )}
                    >
                      <GridIcon className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3rd level calculation selector */}
            {activeSubChild && activeSubChild.length > 0 && (
              <CalculationSelector
                childs={activeSubChild}
                value={calculationMetric ?? activeSubChild[0].metric}
                onChange={(m) => setCalculationMetric(m)}
              />
            )}

            {/* Toolbar: actions + date range */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {selectedIds.length === 0 && (
                  <>
                    {/* Add Data dropdown */}
                    <div ref={addDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setAddDropdownOpen((o) => !o)}
                        className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-500"
                      >
                        <Plus className="h-4 w-4" /> Add Data{" "}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      {addDropdownOpen && (
                        <div className="absolute left-0 top-full z-20 mt-1 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setAddMetricOpen(true);
                              setAddDropdownOpen(false);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Metrics
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAddGoalOpen(true);
                              setAddDropdownOpen(false);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Goals
                          </button>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setProtocolOpen(true)}
                      className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <BookOpen className="h-4 w-4" /> Protocol
                    </button>
                  </>
                )}

                {selectedIds.length === 1 && (
                  <>
                    {/* Update Data dropdown */}
                    <div ref={updateDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setUpdateDropdownOpen((o) => !o)}
                        className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-500"
                      >
                        <Pencil className="h-4 w-4" /> Update Data{" "}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      {updateDropdownOpen && (
                        <div className="absolute left-0 top-full z-20 mt-1 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              handleEditOpen();
                              setUpdateDropdownOpen(false);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Metrics
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(selectedIds[0]);
                              setUpdateGoalOpen(true);
                              setUpdateDropdownOpen(false);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Goals
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {selectedIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" /> Delete ({selectedIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="text-sm text-slate-500 hover:text-slate-700 hover:underline"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>

              {/* Date presets */}
              <div className="flex items-center gap-1">
                {(["1M", "3M", "6M", "1Y", "All", "Custom"] as const).map((p) => {
                  const key = (
                    p === "All" ? "all" : p === "Custom" ? "custom" : p
                  ) as typeof datePreset;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => applyDatePreset(key)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                        datePreset === key
                          ? "bg-blue-600 text-white"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
                      )}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom date inputs */}
            {datePreset === "custom" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={apiDateToInput(startDate)}
                  onChange={(e) => handleStartDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  value={apiDateToInput(endDate)}
                  onChange={(e) => handleEndDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            )}

            {/* Chart / Table / Grid */}
            {graphLoading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="relative">
                  <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
              </div>
            ) : viewMode === "chart" ? (
              <MetricLineChart
                entries={entries}
                label={graphData?.label ?? metricLabel}
                goalLabel={graphData?.goal_label ?? "Goal"}
              />
            ) : effectiveTableViewMode === "grid" ? (
              /* Grid / Card View */
              <div className="space-y-3">
                <div className="flex items-center justify-end gap-2">
                  <select
                    value={perPage}
                    onChange={(e) => {
                      setPerPage(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500"
                  >
                    {PER_PAGE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <span className="text-sm text-slate-500">per page</span>
                </div>

                {pageEntries.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12">
                    <AlertCircle className="h-8 w-8 text-slate-300" />
                    <p className="text-sm text-slate-400">
                      No data for this date range
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {pageEntries.map((entry, idx) => (
                      <div
                        key={entry.id}
                        onClick={() => toggleSelect(entry.id)}
                        style={{ animationDelay: `${idx * 40}ms` }}
                        className={cn(
                          "group relative cursor-pointer rounded-2xl border p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md",
                          selectedIds.includes(entry.id)
                            ? "border-blue-400 bg-blue-50 ring-2 ring-blue-500/20"
                            : "border-slate-200 bg-white hover:border-blue-200",
                        )}
                      >
                        <div
                          className={cn(
                            "absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded border text-white transition-all",
                            selectedIds.includes(entry.id)
                              ? "border-blue-500 bg-blue-500"
                              : "border-slate-300 bg-white",
                          )}
                        >
                          {selectedIds.includes(entry.id) && (
                            <Check className="h-3 w-3" />
                          )}
                        </div>
                        <p className="pr-6 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {entry.date}
                        </p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">
                          {entry.result != null ? (
                            entry.result
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {graphData?.label ?? metricLabel}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Goal
                            </p>
                            <p className="text-sm font-medium text-amber-600">
                              {entry.goal != null ? (
                                entry.goal
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </p>
                          </div>
                          {entry.classification && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                              {entry.classification}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalEntries > 0 && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">
                      Showing{" "}
                      <span className="font-medium text-slate-900">
                        {totalEntries === 0 ? 0 : (page - 1) * perPage + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-medium text-slate-900">
                        {Math.min(page * perPage, totalEntries)}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium text-slate-900">{totalEntries}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronLeft className="h-4 w-4" /> Previous
                      </button>
                      <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Table View */
              <div className="space-y-3">
                <div className="flex items-center justify-end gap-2">
                  <select
                    value={perPage}
                    onChange={(e) => {
                      setPerPage(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500"
                  >
                    {PER_PAGE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <span className="text-sm text-slate-500">per page</span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <th className="w-10 px-3 py-3.5">
                          <button
                            type="button"
                            onClick={toggleAll}
                            className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                          >
                            {isAllSelected ? <Check className="h-3.5 w-3.5" /> : null}
                          </button>
                        </th>
                        <th
                          className="cursor-pointer px-4 py-3.5 font-semibold text-slate-600 hover:bg-slate-100/50"
                          onClick={() => handleSort("date")}
                        >
                          <div className="flex items-center gap-1.5">
                            Test Date
                            {sort === "date" &&
                              (sortDir === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="cursor-pointer px-4 py-3.5 font-semibold text-slate-600 hover:bg-slate-100/50"
                          onClick={() => handleSort("result")}
                        >
                          <div className="flex items-center gap-1.5">
                            Metric Value
                            {sort === "result" &&
                              (sortDir === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th className="px-4 py-3.5 font-semibold text-slate-600">
                          Goal Date
                        </th>
                        <th className="px-4 py-3.5 font-semibold text-slate-600">
                          Goal Value
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {pageEntries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-12 text-center">
                            <div className="flex flex-col items-center gap-3">
                              <AlertCircle className="h-8 w-8 text-slate-300" />
                              <p className="text-sm text-slate-400">
                                No data for this date range
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        pageEntries.map((entry) => (
                          <tr
                            key={entry.id}
                            className="group transition-colors hover:bg-blue-50/30"
                          >
                            <td className="px-3 py-3.5">
                              <button
                                type="button"
                                onClick={() => toggleSelect(entry.id)}
                                className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                              >
                                {selectedIds.includes(entry.id) ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : null}
                              </button>
                            </td>
                            <td className="px-4 py-3.5 font-medium text-slate-900">
                              {entry.date}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700">
                              {entry.result != null ? entry.result : "—"}
                            </td>
                            <td className="px-4 py-3.5 text-slate-600">
                              {entry.goal_date ?? entry.date}
                            </td>
                            <td className="px-4 py-3.5 text-slate-600">
                              {entry.goal != null ? entry.goal : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalEntries > 0 && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">
                      Showing{" "}
                      <span className="font-medium text-slate-900">
                        {totalEntries === 0 ? 0 : (page - 1) * perPage + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-medium text-slate-900">
                        {Math.min(page * perPage, totalEntries)}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium text-slate-900">{totalEntries}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronLeft className="h-4 w-4" /> Previous
                      </button>
                      <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Recent Metrics */}
      {recentData && recentData.metrics && recentData.metrics.length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">Recent Metrics</h3>
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setRecentViewMode("table")}
                title="Table view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  recentViewMode === "table"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setRecentViewMode("grid")}
                title="Card view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  recentViewMode === "grid"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
          {effectiveRecentView === "grid" ? (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:p-6">
              {recentData.metrics.map((m, i) => {
                const isComplex = Array.isArray(m.value);
                return (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {m.date}
                    </p>
                    {isComplex ? (
                      (m.value as { label: string; value: number | null }[]).map(
                        (row, ri) => (
                          <div key={ri} className="flex items-center justify-between">
                            <span className="text-xs text-slate-500">{row.label}</span>
                            <span className="text-sm font-semibold text-slate-900">
                              {row.value != null ? Number(row.value).toFixed(2) : "—"}
                            </span>
                          </div>
                        ),
                      )
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">
                            {recentData.label || metricLabel}
                          </span>
                          <span className="text-lg font-bold text-slate-900">
                            {m.value != null
                              ? String(m.value)
                              : m.result != null
                                ? String(m.result)
                                : "—"}
                          </span>
                        </div>
                        {m.classification && (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            {m.classification}
                          </span>
                        )}
                        {m.deviations && m.deviations.length > 0 && (
                          <div className="space-y-0.5">
                            {m.deviations.map((d, di) => (
                              <p key={di} className="text-xs text-rose-500">
                                {d.label}
                              </p>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto p-4 lg:p-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <td className="pb-3 font-semibold text-slate-600">Date</td>
                    {recentData.metrics.map((m, i) => (
                      <td
                        key={i}
                        className="pb-3 text-center font-medium text-slate-900"
                      >
                        {m.date}
                      </td>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentData.metrics[0]?.value &&
                  typeof recentData.metrics[0].value === "object" &&
                  Array.isArray(recentData.metrics[0].value) ? (
                    (
                      recentData.metrics[0].value as {
                        label: string;
                        value: number | null;
                      }[]
                    ).map((row, ri) => (
                      <tr key={ri}>
                        <td className="py-2.5 font-medium text-slate-700">
                          {row.label}
                        </td>
                        {recentData.metrics.map((m, mi) => {
                          const v = Array.isArray(m.value)
                            ? (m.value as { label: string; value: number | null }[])[ri]
                                ?.value
                            : null;
                          return (
                            <td key={mi} className="py-2.5 text-center text-slate-600">
                              {v != null ? Number(v).toFixed(2) : "—"}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr>
                        <td className="py-2.5 font-medium text-slate-700">
                          {recentData.label || metricLabel}
                        </td>
                        {recentData.metrics.map((m, i) => (
                          <td key={i} className="py-2.5 text-center text-slate-600">
                            {m.value != null
                              ? String(m.value)
                              : m.result != null
                                ? String(m.result)
                                : "—"}
                          </td>
                        ))}
                      </tr>
                      {recentData.metrics[0]?.classification !== undefined && (
                        <tr>
                          <td className="py-2.5 font-medium text-slate-700">
                            Classification
                          </td>
                          {recentData.metrics.map((m, i) => (
                            <td key={i} className="py-2.5 text-center text-slate-600">
                              {m.classification ?? "—"}
                            </td>
                          ))}
                        </tr>
                      )}
                      {recentData.metrics[0]?.deviations?.length > 0 && (
                        <tr>
                          <td className="py-2.5 font-medium text-slate-700">
                            Deviations
                          </td>
                          {recentData.metrics.map((m, i) => (
                            <td key={i} className="py-2.5 text-center text-slate-600">
                              {m.deviations?.map((d, di) => (
                                <span key={di} className="block text-xs">
                                  {d.label}
                                </span>
                              )) ?? "—"}
                            </td>
                          ))}
                        </tr>
                      )}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Comparison */}
      {recentData?.comparison && recentData.comparison.length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">Comparison</h3>
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setComparisonViewMode("table")}
                title="Table view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  comparisonViewMode === "table"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setComparisonViewMode("grid")}
                title="Card view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  comparisonViewMode === "grid"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
          {effectiveComparisonView === "grid" ? (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:p-6">
              {recentData.comparison.map((c, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {c.classification}
                  </span>
                  <div className="flex items-center justify-between">
                    <div className="text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        From
                      </p>
                      <p className="text-lg font-bold text-slate-900">
                        {c.measurement_from}
                      </p>
                    </div>
                    <div className="text-slate-300">→</div>
                    <div className="text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        To
                      </p>
                      <p className="text-lg font-bold text-slate-900">
                        {c.measurement_to}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto p-4 lg:p-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-3 text-left font-semibold text-slate-600">
                      Classification
                    </th>
                    <th className="pb-3 text-left font-semibold text-slate-600">
                      From
                    </th>
                    <th className="pb-3 text-left font-semibold text-slate-600">To</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentData.comparison.map((c, i) => (
                    <tr key={i}>
                      <td className="py-2.5 font-medium text-slate-700">
                        {c.classification}
                      </td>
                      <td className="py-2.5 text-slate-600">{c.measurement_from}</td>
                      <td className="py-2.5 text-slate-600">{c.measurement_to}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Row: High priority | Circumferences */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <AlertTriangle className="h-4 w-4 text-slate-400" />
              High Priority Metrics
            </h2>
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setHighPriorityViewMode("table")}
                title="Table view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  effectiveHighPriorityView === "table"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setHighPriorityViewMode("grid")}
                title="Card view"
                className={cn(
                  "rounded-lg p-1.5 transition-all",
                  effectiveHighPriorityView === "grid"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
          {highPriorityLoading ? (
            <div className="flex h-24 items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : highPriority.length === 0 ? (
            <p className="rounded-xl bg-slate-50 py-6 text-center text-sm text-slate-400 m-5">
              No high priority metrics.
            </p>
          ) : effectiveHighPriorityView === "grid" ? (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:p-5">
              {highPriority.map((row: HighPriorityMetricItem, i: number) => (
                <div
                  key={i}
                  className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {row.date ?? "—"}
                  </p>
                  <p className="mt-2 text-base font-bold text-slate-900 leading-snug">
                    {row.metric ?? "—"}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    {row.classification ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 border border-amber-200">
                        {row.classification}
                      </span>
                    ) : (
                      <span />
                    )}
                    {row.days != null && (
                      <span className="text-xs font-semibold text-slate-500">
                        {row.days}d ago
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                      Metric
                    </th>
                    <th className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                      Classification
                    </th>
                    <th className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                      Date
                    </th>
                    <th className="px-4 py-2.5 text-xs font-semibold text-slate-500">
                      Days
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {highPriority.map((row: HighPriorityMetricItem, i: number) => (
                    <tr key={i} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {row.metric ?? "—"}
                      </td>
                      <td className="px-4 py-2 text-slate-600">
                        {row.classification ?? "—"}
                      </td>
                      <td className="px-4 py-2 text-slate-500">{row.date ?? "—"}</td>
                      <td className="px-4 py-2 text-slate-600">{row.days ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Ruler className="h-4 w-4 text-slate-400" />
            Circumferences{" "}
            {gender ? (
              <span className="text-xs font-normal text-slate-400">({gender})</span>
            ) : null}
          </h2>
          {circumferencesLoading ? (
            <div className="flex h-24 items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="flex min-h-70 justify-between">
              <div className="relative w-1/3">
                {[
                  { label: "Neck", top: "6%" },
                  { label: "Chest", top: "19%" },
                  { label: "Waist", top: "32%" },
                  { label: "Hip", top: "45%" },
                ].map(({ label, top }) => {
                  const item = findCircumference(label);
                  const val = item?.value;
                  const num =
                    typeof val === "number"
                      ? val
                      : val !== "" && val != null
                        ? Number(val)
                        : NaN;
                  const display =
                    !Number.isNaN(num) && num !== 0 ? num.toFixed(2) : "0.00";
                  return (
                    <div
                      key={label}
                      className="absolute left-0 right-0 border-b border-slate-200 px-1 py-0.5 text-left text-xs"
                      style={{ top }}
                    >
                      {label}:{" "}
                      <span className="font-semibold text-slate-900">{display}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex w-1/3 items-center justify-center px-2">
                <img
                  src={gender === "Female" ? "/images/female.png" : "/images/male.png"}
                  alt="Body outline"
                  className="h-full max-h-65 w-full object-contain"
                />
              </div>
              <div className="relative w-1/3">
                {[
                  { label: "Bicep", bottom: "68%" },
                  { label: "Forearm", bottom: "56%" },
                  { label: "Thigh", bottom: "40%" },
                  { label: "Calf", bottom: "20%" },
                ].map(({ label, bottom }) => {
                  const item = findCircumference(label);
                  const val = item?.value;
                  const num =
                    typeof val === "number"
                      ? val
                      : val !== "" && val != null
                        ? Number(val)
                        : NaN;
                  const display =
                    !Number.isNaN(num) && num !== 0 ? num.toFixed(2) : "0.00";
                  return (
                    <div
                      key={label}
                      className="absolute left-0 right-0 border-b border-slate-200 px-1 py-0.5 text-right text-xs"
                      style={{ bottom }}
                    >
                      {label}:{" "}
                      <span className="font-semibold text-slate-900">{display}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <MetricFormModal
        open={addMetricOpen}
        onOpenChange={setAddMetricOpen}
        profileId={profileId}
        metric={effectiveMetric}
        category={activeCategory || null}
        label={metricLabel}
        editingId={null}
        onSuccess={refreshData}
      />

      <MetricFormModal
        open={editMetricOpen}
        onOpenChange={(o) => {
          setEditMetricOpen(o);
          if (!o) setEditingId(null);
        }}
        profileId={profileId}
        metric={effectiveMetric}
        category={activeCategory || null}
        label={metricLabel}
        editingId={editingId}
        onSuccess={refreshData}
      />

      <GoalFormModal
        open={addGoalOpen}
        onOpenChange={setAddGoalOpen}
        profileId={profileId}
        metric={effectiveMetric}
        label={metricLabel}
        onSuccess={refreshData}
      />

      <GoalUpdateModal
        open={updateGoalOpen}
        onOpenChange={(o) => {
          setUpdateGoalOpen(o);
          if (!o) setEditingId(null);
        }}
        profileId={profileId}
        metric={effectiveMetric}
        label={metricLabel}
        editingId={editingId}
        onSuccess={refreshData}
      />

      <ProtocolModal
        open={protocolOpen}
        onOpenChange={setProtocolOpen}
        metric={effectiveMetric}
        label={metricLabel}
      />

      <DeleteConfirmModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        count={selectedIds.length}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
      />

      <ProgressPhotoUploadModal
        profileId={profileId}
        open={uploadPhotoOpen}
        onOpenChange={setUploadPhotoOpen}
      />
    </div>
  );
}
