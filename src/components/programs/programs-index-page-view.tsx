"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  BookOpen,
  AlertCircle,
  Check,
  List as ListIcon,
  LayoutGrid as GridIcon,
  Copy,
  Printer,
} from "lucide-react";
import {
  useProgramsList,
  useDeleteAccountPrograms,
  fetchProgramPdf,
} from "@/hooks/use-programs";
import { useUser } from "@/hooks/use-user";
import { useUsersList } from "@/hooks/use-users";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import type { ProgramListItem, ProgramSortField } from "@/types/programs";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { FilterDropdown, SortIndicator } from "@/components/ui/filter-dropdown";
import { toast } from "sonner";

// ── Page ───────────────────────────────────────────────────────────────────────

export function ProgramsPageView() {
  const router = useRouter();
  const isMobile = useIsMobile();

  // ── Current user ─────────────────────────────────────────────────────────────
  const { data: userData } = useUser();
  const currentUserId = userData?.data?.id ?? null;

  // ── Filter data ───────────────────────────────────────────────────────────────
  const { data: usersData } = useUsersList();
  const creatorOptions = (usersData?.data ?? []).map((u) => ({
    id: u.id,
    label: `${u.first_name} ${u.last_name}`.trim(),
  }));

  // ── View mode ─────────────────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const openCreate = () => router.push("/library/programs/create");
  const openEdit = (id: number) => router.push(`/library/programs/${id}`);

  // ── Tabs ─────────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<"all" | "mine">("all");

  // ── Filters ───────────────────────────────────────────────────────────────────
  const [selectedCreatorIds, setSelectedCreatorIds] = useState<number[]>([]);

  // ── Table state ───────────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sort, setSort] = useState<ProgramSortField | "">("");
  const [sortBy, setSortBy] = useState<"asc" | "desc">("desc");

  // ── Selection ─────────────────────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [printing, setPrinting] = useState(false);
  // ── Delete modal ──────────────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<number[] | null>(null);

  // ── Debounce search ───────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(t);
  }, [search]);

  function handleSort(field: ProgramSortField) {
    if (sort === field) {
      setSortBy((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  }

  // ── Creator IDs for API ───────────────────────────────────────────────────────
  const apiCreatorIds =
    tab === "mine" && currentUserId != null ? [currentUserId] : selectedCreatorIds;

  // ── Data ──────────────────────────────────────────────────────────────────────
  const { data, isLoading } = useProgramsList({
    search: debouncedSearch,
    page,
    perPage,
    sort,
    sortBy,
    creator_ids: apiCreatorIds,
  });

  const handleDuplicate = (id: number) => {
    router.push(`/library/programs/create?from=${id}`);
  };

  const handlePrint = async (id: number) => {
    router.push(`/pdf/program/${id}/print`);
  };

  const programs: ProgramListItem[] = data?.programs ?? [];
  const totalPages = data?.last_page ?? 1;
  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  // ── Mutations ─────────────────────────────────────────────────────────────────
  const deleteMutation = useDeleteAccountPrograms();

  // ── Selection helpers ─────────────────────────────────────────────────────────
  const isSelected = (id: number) => selectedIds.includes(id);
  const isAllPageSelected =
    programs.length > 0 && programs.every((p) => selectedIds.includes(p.id));

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectAllOnPage = () => setSelectedIds(programs.map((p) => p.id));
  const clearSelection = () => setSelectedIds([]);

  // ── Delete handlers ───────────────────────────────────────────────────────────
  function handleDelete() {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget, {
      onSuccess: () => {
        setDeleteTarget(null);
        setSelectedIds((prev) => prev.filter((id) => !deleteTarget.includes(id)));
      },
    });
  }

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    deleteMutation.mutate(selectedIds, { onSuccess: () => clearSelection() });
  }

  // ── Clear filters ─────────────────────────────────────────────────────────────
  const activeFilterCount = selectedCreatorIds.length;

  const clearAllFilters = () => {
    setSelectedCreatorIds([]);
    setSearch("");
    setPage(1);
  };

  return (
    <div>
      {/* ── Page Header ── */}
      <div className="relative z-0 px-4 pt-8 md:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Programs</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your program library and assign workouts to profiles.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={openCreate}
              className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
            >
              <Plus className="h-4 w-4" />
              <span>Create Program</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* ── Toolbar ── */}
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            {/* Left: Tabs + Filters */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Tabs */}
              <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
                {(["all", "mine"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setPage(1);
                      setSelectedIds([]);
                      if (t === "mine") setSelectedCreatorIds([]);
                    }}
                    className={cn(
                      "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200",
                      tab === t
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                        : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                    )}
                  >
                    {t === "all" ? "All Programs" : "My Programs"}
                  </button>
                ))}
              </div>

              {/* Created By filter — hidden on My Programs tab */}
              {tab === "all" && (
                <FilterDropdown
                  portalId="program-creator-filter-portal"
                  label="Created By"
                  options={creatorOptions}
                  selected={selectedCreatorIds}
                  onChange={(ids) => {
                    setSelectedCreatorIds(ids);
                    setPage(1);
                  }}
                />
              )}
            </div>

            {/* Right: Search + view controls */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="group relative w-full sm:w-64 md:max-w-80">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                </div>
                <input
                  type="text"
                  placeholder="Search programs..."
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
                {/* View mode toggle */}
                <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-lg p-1.5 transition-all ${
                      viewMode === "list"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Table view"
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`rounded-lg p-1.5 transition-all ${
                      viewMode === "grid"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Grid view"
                  >
                    <GridIcon className="h-4 w-4" />
                  </button>
                </div>

                {/* Per page */}
                <select
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {PER_PAGE_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* ── Content ── */}
          <div className="min-h-100 flex-1">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading programs...
                </p>
              </div>
            ) : programs.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                {debouncedSearch || activeFilterCount > 0 ? (
                  <>
                    <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                      <AlertCircle className="h-10 w-10 text-slate-300" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-slate-900">
                        No results found
                      </h3>
                      <p className="mx-auto max-w-xs text-sm text-slate-500">
                        We couldn&apos;t find any results matching your criteria.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    >
                      Clear Filters
                    </button>
                  </>
                ) : (
                  <>
                    <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                      <BookOpen className="h-10 w-10 text-slate-300" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-slate-900">
                        No programs yet
                      </h3>
                      <p className="text-sm text-slate-500">
                        {tab === "mine"
                          ? "You haven't created any programs yet."
                          : "No programs in the library yet."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreate}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      Create Program
                    </button>
                  </>
                )}
              </div>
            ) : effectiveViewMode === "list" ? (
              // ── Table ──
              <div className="overflow-x-auto">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      disabled={deleteMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-800 hover:underline"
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
                        onClick={() => handleSort("title")}
                      >
                        <div className="flex items-center gap-2">
                          Program Name{" "}
                          <SortIndicator field="title" sort={sort} sortBy={sortBy} />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                        onClick={() => handleSort("workouts-assigned")}
                      >
                        <div className="flex items-center gap-2">
                          Workouts{" "}
                          <SortIndicator
                            field="workouts-assigned"
                            sort={sort}
                            sortBy={sortBy}
                          />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                        onClick={() => handleSort("created-by")}
                      >
                        <div className="flex items-center gap-2">
                          Created By{" "}
                          <SortIndicator
                            field="created-by"
                            sort={sort}
                            sortBy={sortBy}
                          />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                        onClick={() => handleSort("created-at")}
                      >
                        <div className="flex items-center gap-2">
                          Created Date{" "}
                          <SortIndicator
                            field="created-at"
                            sort={sort}
                            sortBy={sortBy}
                          />
                        </div>
                      </th>
                      <th
                        className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                        onClick={() => handleSort("profiles-assigned")}
                      >
                        <div className="flex items-center gap-2">
                          Profiles Assigned{" "}
                          <SortIndicator
                            field="profiles-assigned"
                            sort={sort}
                            sortBy={sortBy}
                          />
                        </div>
                      </th>
                      <th className="px-6 py-4 pr-6 text-left font-semibold text-slate-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {programs.map((p) => (
                      <tr
                        key={p.id}
                        className="group transition-all hover:bg-blue-50/30"
                      >
                        <td className="px-2 py-4 pl-4">
                          <button
                            type="button"
                            onClick={() => toggleSelection(p.id)}
                            className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                            aria-label={isSelected(p.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(p.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                        </td>
                        <td className="max-w-55 px-6 py-4">
                          <button
                            type="button"
                            onClick={() => openEdit(p.id)}
                            className="truncate text-left font-medium text-slate-900 hover:text-blue-600"
                          >
                            {p.title}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {p.workouts_assigned}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {p.created_by ?? "—"}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {formatDate(p.created_at)}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {p.profiles_assigned}
                        </td>
                        <td className="py-4 pr-6 pl-0 text-left">
                          <div className="flex transform items-center justify-start gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                            {p.is_editable && (
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => openEdit(p.id)}
                                className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(p.id)}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Print"
                              onClick={() => handlePrint(p.id)}
                              disabled={printing}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => setDeleteTarget([p.id])}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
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
              // ── Grid ──
              <div className="flex flex-col">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      disabled={deleteMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-800 hover:underline"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {programs.map((p) => (
                    <div
                      key={p.id}
                      className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSelection(p.id)}
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                            aria-label={isSelected(p.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(p.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                          <h3 className="truncate font-bold">
                            <button
                              type="button"
                              onClick={() => openEdit(p.id)}
                              className="text-left text-slate-900 hover:text-blue-600"
                            >
                              {p.title}
                            </button>
                          </h3>
                        </div>
                      </div>
                      <div className="mt-4">
                        <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
                          <span className="font-bold">Workouts:</span>{" "}
                          {p.workouts_assigned} workout
                          {p.workouts_assigned !== 1 ? "s" : ""}
                        </p>
                        <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
                          <span className="font-bold">Created By:</span>{" "}
                          {p.created_by || "—"}
                        </p>
                      </div>
                      <div className="mt-0 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                            Assigned
                          </span>
                          <div className="flex flex-wrap gap-1">
                            <div className="flex h-6 items-center justify-center whitespace-nowrap rounded-full bg-blue-100 px-2 text-[10px] font-bold text-blue-600 ring-1 ring-white shadow-sm">
                              {p.profiles_assigned} profile
                              {p.profiles_assigned !== 1 ? "s" : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          {p.is_editable && (
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEdit(p.id)}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => handleDuplicate(p.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Print"
                            onClick={() => handlePrint(p.id)}
                            disabled={printing}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => setDeleteTarget([p.id])}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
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
                  disabled={page <= 1}
                  onClick={() => page > 1 && setPage((p) => p - 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => page < totalPages && setPage((p) => p + 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Delete confirm modal ── */}
      <ResponsiveModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>
              Delete Program{(deleteTarget?.length ?? 0) > 1 ? "s" : ""}?
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {(deleteTarget?.length ?? 0) > 1
                ? `Delete ${deleteTarget?.length} programs? This cannot be undone.`
                : "Delete this program? This cannot be undone."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
