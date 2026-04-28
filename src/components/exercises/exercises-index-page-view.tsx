"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  List as ListIcon,
  LayoutGrid as GridIcon,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Users,
  AlertCircle,
  Filter,
  ChevronDown,
  Check,
  Pencil,
  ChevronUp,
  Copy,
  Printer,
} from "lucide-react";
import {
  fetchExercisePdf,
  useDeleteExercise,
  useDeleteExercises,
  useDictionary,
  useExercises,
} from "@/hooks/use-exercises";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { FilterDropdown } from "@/components/ui/filter-dropdown";
import {
  FILTER_FIELDS,
  DictionaryItem,
  ColumnKey,
  COLUMN_OPTIONS,
} from "@/types/exercise";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { toast } from "sonner";
import { fetchWorkoutPdf } from "@/hooks/use-workouts";
import { getEmbedUrl } from "@/lib/media-utils";
import { ExerciseCardMedia } from "./exercise-image-loader";

export function ExercisesPageView() {
  const router = useRouter();
  const isMobile = useIsMobile();

  const showField = (id: number) => {
    // If "All" is selected, show everything
    if (selectedFieldIds.includes(0)) return true;

    return selectedFieldIds.includes(id);
  };

  const [selectedFieldIds, setSelectedFieldIds] = useState<number[]>(
    FILTER_FIELDS.map((f) => f.id), // initially select all
  );
  const [printing, setPrinting] = useState(false);

  const handleFieldFilterChange = (ids: number[]) => {
    // If "All" was just added, select everything; if "All" was just removed, clear
    const hadAll = selectedFieldIds.includes(0);
    const hasAll = ids.includes(0);
    if (!hadAll && hasAll) {
      setSelectedFieldIds(FILTER_FIELDS.map((f) => f.id));
    } else if (hadAll && !hasAll) {
      setSelectedFieldIds([]);
    } else {
      // Auto-add "All" when all individual fields are selected
      const nonAllFields = FILTER_FIELDS.filter((f) => f.id !== 0);
      const allSelected = nonAllFields.every((f) => ids.includes(f.id));
      setSelectedFieldIds(allSelected ? FILTER_FIELDS.map((f) => f.id) : ids);
    }
    setPage(1);
  };

  const [columnFilterOpen, setColumnFilterOpen] = useState(false);
  const [columnFilter, setColumnFilter] = useState<ColumnKey | null>(null);
  const columnFilterRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!columnFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (columnFilterRef.current?.contains(e.target as Node)) return;
      setColumnFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [columnFilterOpen]);

  const [columnValueOpen, setColumnValueOpen] = useState(false);
  const [columnValue, setColumnValue] = useState<DictionaryItem | null>(null);
  const columnValueRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!columnValueOpen) return;
    const handle = (e: MouseEvent) => {
      if (columnValueRef.current?.contains(e.target as Node)) return;
      setColumnValueOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [columnValueOpen]);
  // -----------------------------
  // Table / Pagination State
  // -----------------------------
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sort, setSort] = useState("");
  const [sortBy, setSortBy] = useState("desc");
  const handleSort = (field: string) => {
    if (sort === field) {
      setSortBy(sortBy === "asc" ? "desc" : "asc");
    } else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  };
  const {
    data: exercises,
    isLoading,
    isError,
    refetch,
  } = useExercises({
    search,
    page,
    perPage,
    ...(columnValue && {
      columnFilter,
      columnValue: columnValue.id,
    }),
    sort,
    sortBy,
  });
  const { data: dictionaryData } = useDictionary();
  const columnValueOptions = useMemo<DictionaryItem[]>(() => {
    if (!columnFilter) return [];

    return dictionaryData?.[columnFilter] ?? [];
  }, [columnFilter, dictionaryData]);
  const filteredExercises = useMemo(() => {
    return exercises?.exercises ?? [];
  }, [exercises]);

  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const deleteExercise = useDeleteExercise();
  const deleteExercises = useDeleteExercises();

  const toggleSelection = (id: number) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const selectAllOnPage = () => setSelectedIds(filteredExercises.map((e) => e.id));
  const clearSelection = () => setSelectedIds([]);
  const isSelected = (id: number) => selectedIds.includes(id);
  const isAllPageSelected =
    filteredExercises.length > 0 &&
    filteredExercises.every((e) => selectedIds.includes(e.id));

  const handleDelete = (id: number) => {
    deleteExercise.mutate(id, {
      onSuccess: () => setConfirmDelete(null),
    });
  };

  const handleBulkDelete = () => {
    deleteExercises.mutate(selectedIds, {
      onSuccess: () => {
        clearSelection();
        setBulkDeleteOpen(false);
      },
    });
  };
  // Use API data for pagination
  const total = exercises?.total ?? 0;
  const currentPage = exercises?.current_page ?? 1;
  const lastPage = exercises?.last_page ?? 1;

  // Calculate the range of items on the current page
  const from = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, total);

  // Button states
  const canPrev = currentPage > 1;
  const canNext = currentPage < lastPage;

  const handleDuplicate = (id: number) => {
    router.push(`/exercises/create?from=${id}`);
  };

  const handlePrint = async (id: number) => {
    try {
      setPrinting(true);
      const path = await fetchExercisePdf(id);
      console.log(path);
      setPrinting(false);
      if (path) {
        window.open(path, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Unable to generate PDF. Please try again.");
      }
    } catch {
      toast.error("Unable to generate PDF. Please try again.");
      setPrinting(false);
    }
  };

  const clearColumnFilter = () => {
    setColumnFilter(null);
    setPage(1);
    setColumnFilterOpen(false);
    setColumnValue(null);
  };
  const clearColumnValueFilter = () => {
    setColumnValue(null);
    setPage(1);
    setColumnValueOpen(false);
  };
  const clearAllFilters = () => {
    setSearch("");
    clearColumnFilter();
  };
  const handleColumnSelect = (columnKey: ColumnKey) => {
    setColumnFilter(columnKey);
    setColumnValue(null);
    setPage(1);
    setColumnFilterOpen(false);
  };
  // UI
  return (
    <div>
      {/* Header */}
      <div className="relative z-0 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
                Exercises
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your exercise library and filter by training attributes.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  router.push("/exercises/create");
                }}
                className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
              >
                <Plus className="h-4 w-4" />
                <span>Create Exercise</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            {/* Left: Filters */}
            {!isMobile && (
              <div className="flex items-center gap-3 shrink-0">
                {/* Fields — uses shared FilterDropdown */}
                <FilterDropdown
                  portalId="field-filter-portal"
                  label="Field"
                  options={FILTER_FIELDS}
                  selected={selectedFieldIds}
                  onChange={handleFieldFilterChange}
                />

                {/* Column Select */}
                <div
                  ref={columnFilterRef}
                  style={{ maxWidth: "160px" }}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => setColumnFilterOpen((o) => !o)}
                    className={`w-full flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                      columnFilter != null
                        ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                        : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <Filter className="h-4 w-4 shrink-0" />
                    <span className="truncate min-w-0 flex-1">
                      {COLUMN_OPTIONS.find((f) => f.key === columnFilter)?.label ??
                        "Column"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${columnFilterOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {columnFilterOpen && (
                    <div className="absolute left-0 top-full z-50 mt-2 min-w-55 max-w-75 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Filter by column
                        </p>
                      </div>
                      <div className="max-h-56 overflow-y-auto py-1">
                        {COLUMN_OPTIONS.map((f) => {
                          const isSelected = columnFilter === f.key;
                          return (
                            <button
                              key={f.key}
                              type="button"
                              onClick={() => handleColumnSelect(f.key)}
                              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
                              >
                                {isSelected ? <Check className="h-3 w-3" /> : null}
                              </span>
                              <span className="truncate font-medium text-slate-700">
                                {f.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {columnFilter != null && (
                        <div className="border-t border-slate-100 px-2 py-2">
                          <button
                            type="button"
                            onClick={clearColumnFilter}
                            className="w-full rounded-lg py-2 text-sm font-medium text-slate-500 hover:bg-slate-50"
                          >
                            Clear filter
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Column Value Select */}
                <div
                  ref={columnValueRef}
                  style={{ maxWidth: "160px" }}
                  className="relative"
                >
                  <button
                    type="button"
                    disabled={!columnFilter}
                    onClick={() => setColumnValueOpen((o) => !o)}
                    className={`w-full flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                      columnValue != null
                        ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                        : "border-slate-200 bg-slate-50/80 text-slate-600 enabled:hover:border-slate-300 disabled:opacity-70 enabled:hover:bg-slate-100"
                    }`}
                  >
                    <Filter className="h-4 w-4 shrink-0" />
                    <span className="truncate min-w-0 flex-1">
                      {columnValue?.title ?? "Value"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${columnValueOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {columnValueOpen && (
                    <div className="absolute left-0 top-full z-50 mt-2 min-w-55 max-w-75 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Filter by value
                        </p>
                      </div>
                      <div className="max-h-56 overflow-y-auto py-1">
                        {columnValueOptions.map((f) => {
                          const isSelected = columnValue?.id === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                setColumnValue(f);
                                setPage(1);
                                setColumnValueOpen(false);
                              }}
                              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
                              >
                                {isSelected ? <Check className="h-3 w-3" /> : null}
                              </span>
                              <span className="truncate font-medium text-slate-700">
                                {f.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {columnValue != null && (
                        <div className="border-t border-slate-100 px-2 py-2">
                          <button
                            type="button"
                            onClick={clearColumnValueFilter}
                            className="w-full rounded-lg py-2 text-sm font-medium text-slate-500 hover:bg-slate-50"
                          >
                            Clear filter
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Right: Search + View controls */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="group relative  w-full sm:w-64 md:max-w-80">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                </div>
                <input
                  type="text"
                  placeholder="Search exercises..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className="hidden h-8 w-px bg-slate-200 sm:block" />

              <div className="flex flex-row gap-3">
                {/* View Mode Toggle */}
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

                {/* Per Page */}
                <select
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[10, 20, 50, 100].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="min-h-100 flex-1">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading exercises...
                </p>
              </div>
            ) : isError ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
                <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    Unable to load exercises
                  </h3>
                  <p className="mx-auto max-w-xs text-sm text-slate-500">
                    We couldn&apos;t connect to the server.
                  </p>
                </div>
                <button
                  onClick={() => refetch()}
                  className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  Try Again
                </button>
              </div>
            ) : filteredExercises.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Users className="h-10 w-10 text-slate-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    No exercises found
                  </h3>
                  <p className="text-sm text-slate-500">
                    We couldn&apos;t find any results matching your criteria.
                  </p>
                </div>
                <button
                  onClick={clearAllFilters}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : effectiveViewMode === "list" ? (
              <div className="overflow-x-auto">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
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
                      {/* Exercise Name */}
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 first:pl-8 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("title")}
                      >
                        <div className="flex items-center gap-2">
                          Exercise name
                          {sort === "title" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                sortBy === "desc" ? "rotate-180" : "rotate-0 "
                              }`}
                            />
                          )}
                        </div>
                      </th>

                      {/* Body Segment */}
                      {showField(1) && (
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("body_segment")}
                        >
                          <div className="flex items-center gap-2">
                            Body Segment
                            {sort === "body_segment" && (
                              <ChevronUp
                                className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                  sortBy === "desc" ? "rotate-180" : "rotate-0 "
                                }`}
                              />
                            )}
                          </div>
                        </th>
                      )}

                      {/* Primary Muscle(s) */}
                      {showField(2) && (
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("muscle")}
                        >
                          <div className="flex items-center gap-2">
                            Primary Muscle(s)
                            {sort === "muscle" && (
                              <ChevronUp
                                className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                  sortBy === "desc" ? "rotate-180" : "rotate-0 "
                                }`}
                              />
                            )}
                          </div>
                        </th>
                      )}

                      {/* Equipment */}
                      {showField(3) && (
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("equipment")}
                        >
                          <div className="flex items-center gap-2">
                            Equipment
                            {sort === "equipment" && (
                              <ChevronUp
                                className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                  sortBy === "desc" ? "rotate-180" : "rotate-0 "
                                }`}
                              />
                            )}
                          </div>
                        </th>
                      )}

                      {/* Mechanics */}
                      {showField(4) && (
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("mechanic")}
                        >
                          <div className="flex items-center gap-2">
                            Mechanics
                            {sort === "mechanic" && (
                              <ChevronUp
                                className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                  sortBy === "desc" ? "rotate-180" : "rotate-0 "
                                }`}
                              />
                            )}
                          </div>
                        </th>
                      )}

                      {/* Force */}
                      {showField(5) && (
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("force")}
                        >
                          <div className="flex items-center gap-2">
                            Force
                            {sort === "force" && (
                              <ChevronUp
                                className={`h-4 w-4 text-blue-500 transition duration-200 ${
                                  sortBy === "desc" ? "rotate-180" : "rotate-0 "
                                }`}
                              />
                            )}
                          </div>
                        </th>
                      )}

                      {/* Units (no sorting) */}
                      {showField(6) && (
                        <th className="px-6 py-4 font-semibold text-slate-600">
                          Units
                        </th>
                      )}
                      <th className="px-6 py-4 text-left font-semibold text-slate-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredExercises.map((exercise) => (
                      <tr key={exercise.id} className="group hover:bg-blue-50/30">
                        <td className="w-10 px-2 py-4 pl-4">
                          <button
                            type="button"
                            onClick={() => toggleSelection(exercise.id)}
                            className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                            aria-label={isSelected(exercise.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(exercise.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                        </td>
                        {/* Exercise Name */}
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/exercises/edit/${exercise.id}`)
                            }
                            className="text-left font-semibold text-slate-900 hover:text-blue-600"
                          >
                            {exercise.title}
                          </button>
                        </td>

                        {showField(1) && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            {exercise.body_segment?.title ?? "-"}
                          </td>
                        )}

                        {showField(2) && (
                          <td className="px-6 py-4">{exercise.muscle?.title ?? "-"}</td>
                        )}

                        {showField(3) && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            {exercise.equipment?.title ?? "-"}
                          </td>
                        )}

                        {showField(4) && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            {exercise.mechanic?.title ?? "-"}
                          </td>
                        )}

                        {showField(5) && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            {exercise.force?.title ?? "-"}
                          </td>
                        )}

                        {showField(6) && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            {exercise.variables?.join(", ") ?? "-"}
                          </td>
                        )}
                        <td className="pl-0 py-4 pr-6 text-right">
                          <div className="flex transform items-center justify-start gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                            <button
                              onClick={() => {
                                router.push(`/exercises/edit/${exercise.id}`);
                              }}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="Edit Exercise"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(exercise.id)}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Print"
                              onClick={() => handlePrint(exercise.id)}
                              disabled={printing}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(exercise.id)}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete exercise"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <>
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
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
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredExercises.map((exercise, idx) => (
                    <div
                      key={exercise.id}
                      className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      {/* Title row */}
                      <div className="flex min-w-0 items-start justify-between p-5 pb-3">
                        <div className="flex min-w-0 items-start gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSelection(exercise.id)}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100 mt-0.5"
                            aria-label={isSelected(exercise.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(exercise.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                          <h3 className="min-w-0 font-bold">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(`/exercises/edit/${exercise.id}`)
                              }
                              title={exercise.title}
                              className="block w-full truncate text-left text-slate-900 hover:text-blue-600"
                            >
                              {exercise.title}
                            </button>
                          </h3>
                        </div>
                      </div>

                      {/* Video */}
                      {exercise.video_source && exercise.video_type ? (
                        <div
                          className="relative w-full overflow-hidden bg-slate-900"
                          style={{ paddingBottom: "52%" }}
                        >
                          <div className="absolute inset-0">
                            <iframe
                              //@ts-expect-error can't seem to bypass type issue
                              src={getEmbedUrl(
                                exercise.video_type,
                                exercise.video_source,
                              )}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        </div>
                      ) : (
                        <ExerciseCardMedia
                          screenshotPath={exercise.video_source_preview_url}
                          title={exercise.title}
                        />
                      )}

                      {/* Body */}
                      <div className="flex flex-1 flex-col justify-between p-5 pt-3">
                        <div>
                          <p
                            title={exercise.muscle?.title}
                            className="mt-1 line-clamp-2 text-xs text-slate-500 h-8"
                          >
                            <span className="font-bold">Muscles:</span>{" "}
                            {exercise.muscle?.title || "-"}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500 h-8">
                            <span className="font-bold">Equipment:</span>{" "}
                            {exercise.equipment?.title || "-"}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                              Units
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {exercise.variables && exercise.variables.length > 0 ? (
                                <>
                                  {exercise.variables.slice(0, 2).map((v, i) => (
                                    <div
                                      key={i}
                                      className="px-2 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600 ring-1 ring-white shadow-sm whitespace-nowrap"
                                    >
                                      {v}
                                    </div>
                                  ))}
                                  {exercise.variables.length > 2 && (
                                    <div className="px-2 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-1 ring-white shadow-sm">
                                      +{exercise.variables.length - 2}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="px-2 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-1 ring-white shadow-sm">
                                  No units
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                            <button
                              onClick={() =>
                                router.push(`/exercises/edit/${exercise.id}`)
                              }
                              className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(exercise.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Print"
                              onClick={() => handlePrint(exercise.id)}
                              disabled={printing}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(exercise.id)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Pagination */}
          {filteredExercises.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
                <span className="font-medium text-slate-900">{to}</span> of{" "}
                <span className="font-medium text-slate-900">{total}</span> results
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={!canPrev}
                  onClick={() => canPrev && setPage((p) => p - 1)}
                  className="flex cursor-pointer disabled:cursor-not-allowed items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  disabled={!canNext}
                  onClick={() => canNext && setPage((p) => p + 1)}
                  className="flex cursor-pointer disabled:cursor-not-allowed items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Delete Confirmation */}
      <ResponsiveModal
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete Exercise?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this exercise? This action cannot be
              undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              onClick={() => confirmDelete !== null && handleDelete(confirmDelete)}
              disabled={deleteExercise.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              Delete
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* Bulk Delete Confirmation */}
      <ResponsiveModal
        open={bulkDeleteOpen}
        onOpenChange={(open) => {
          if (!open) setBulkDeleteOpen(false);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>
              Delete {selectedIds.length} exercise(s)?
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              onClick={() => setBulkDeleteOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={deleteExercises.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteExercises.isPending ? "Deleting..." : "Delete"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
