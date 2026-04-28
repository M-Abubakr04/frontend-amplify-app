"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useRef } from "react";
import {
  useProfileProgramsList,
  useUpdateProgramStatus,
  useUpdateProgramDate,
  useDeletePrograms,
  fetchProfileProgramPdf,
} from "@/hooks/use-programs";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import { formatDate, inputDateToApi } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import type { ProfileProgramItem } from "@/types/programs";
import { StatusBadge } from "@/components/program/status-badge";
import { DateCell } from "@/components/program/date-cell";
import { AddProgramModal } from "@/components/program/add-program-modal";
import { AddWorkoutModal } from "@/components/program/add-workout-modal";
import { ReferenceSection } from "@/components/program/reference-section";
import {
  Loader2,
  Search,
  Plus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Trash2,
  CheckCircle2,
  XCircle,
  Dumbbell,
  List as ListIcon,
  LayoutGrid as GridIcon,
  Edit2,
  Printer,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@/hooks/use-user";
import { normalizeAppRole } from "@/helpers/feature-permissions";

// ─── Main Page ────────────────────────────────────────────────────────────────

export function ProfileIdProgramPageView() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;

  const isMobile = useIsMobile();
  const { data: userData } = useUser();
  const userRole = userData?.data?.roles;
  const isClient = normalizeAppRole(userRole) === "client";
  const [activeTab, setActiveTab] = useState<"workouts" | "reference">("workouts");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sort, setSort] = useState<string>("created-at");
  const [sortBy, setSortBy] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [addDropdownOpen, setAddDropdownOpen] = useState(false);
  const [addProgramOpen, setAddProgramOpen] = useState(false);
  const [addWorkoutOpen, setAddWorkoutOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [editingDateId, setEditingDateId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatusDropdownOpen, setBulkStatusDropdownOpen] = useState(false);
  const addDropdownRef = useRef<HTMLDivElement>(null);
  const bulkStatusDropdownRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isRefetching } = useProfileProgramsList(profileId, {
    page,
    perPage,
    search,
    sort,
    sortBy,
  });
  const updateStatusMutation = useUpdateProgramStatus(profileId);
  const updateDateMutation = useUpdateProgramDate(profileId);
  const deleteMutation = useDeletePrograms(profileId);

  const programs: ProfileProgramItem[] = data?.programs ?? [];
  const totalPages = data?.last_page ?? 1;
  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectAllOnPage = () => {
    setSelectedIds(programs.map((p) => p.id));
  };

  const clearSelection = () => setSelectedIds([]);

  const isSelected = (id: number) => selectedIds.includes(id);

  const isAllPageSelected =
    programs.length > 0 && programs.every((p) => selectedIds.includes(p.id));

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleSort(nextSort: string) {
    if (sort === nextSort) {
      setSortBy((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
    } else {
      setSort(nextSort);
      setSortBy("asc");
    }
  }

  function handleDelete() {
    if (!deleteConfirmId) return;
    deleteMutation.mutate([deleteConfirmId], {
      onSuccess: () => setDeleteConfirmId(null),
    });
  }

  function handleRowStatusChange(item: ProfileProgramItem, isCompleted: boolean) {
    updateStatusMutation.mutate({
      workout_ids: [item.id],
      is_completed: isCompleted,
    });
  }

  function handleBulkStatusChange(isCompleted: boolean) {
    if (selectedIds.length === 0) return;
    const workoutIds = programs
      .filter((p) => selectedIds.includes(p.id))
      .map((p) => p.id);
    if (workoutIds.length === 0) {
      clearSelection();
      return;
    }
    updateStatusMutation.mutate(
      { workout_ids: workoutIds, is_completed: isCompleted },
      {
        onSuccess: () => {
          clearSelection();
        },
      },
    );
  }

  function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    deleteMutation.mutate(selectedIds, {
      onSuccess: () => {
        clearSelection();
      },
    });
  }

  function handleDateSave(programId: number, dateValue: string) {
    const assigned_date = dateValue ? inputDateToApi(dateValue) : null;
    updateDateMutation.mutate({ programId, assigned_date });
    setEditingDateId(null);
  }
  const [printing, setPrinting] = useState(false);
  const handleDuplicate = (id: number) => {
    router.push(`/profile/${profileId}/workouts/create?from=${id}`);
  };

  const handlePrint = async (id: number) => {
    router.push(`/pdf/profile/${profileId}/${id}/print`);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* ── Tab Toggle ── */}
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
          <div className="no-scrollbar flex overflow-x-auto pb-2 lg:pb-0">
            <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
              {(["workouts", "reference"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 capitalize",
                    activeTab === tab
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                      : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeTab === "workouts" && (
          <>
            {/* ── Header ── */}
            <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search workouts..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* list/grid toggle — desktop only */}
                <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="Table view"
                    className={cn(
                      "rounded-lg p-1.5 transition-all",
                      viewMode === "list"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600",
                    )}
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Grid view"
                    className={cn(
                      "rounded-lg p-1.5 transition-all",
                      viewMode === "grid"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600",
                    )}
                  >
                    <GridIcon className="h-4 w-4" />
                  </button>
                </div>

                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  {PER_PAGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>

                <div className="relative" ref={addDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setAddDropdownOpen((o) => !o)}
                    className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                  >
                    {isRefetching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Add
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {addDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setAddDropdownOpen(false)}
                      />
                      <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                        {!isClient && (
                          <button
                            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                            onClick={() => {
                              setAddDropdownOpen(false);
                              setAddProgramOpen(true);
                            }}
                          >
                            <Dumbbell className="h-4 w-4 text-slate-400" />
                            Add Program
                          </button>
                        )}
                        <button
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                          onClick={() => {
                            setAddDropdownOpen(false);
                            setAddWorkoutOpen(true);
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4 text-slate-400" />
                          Add Workout
                        </button>
                        <button
                          className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                          onClick={() => {
                            setAddDropdownOpen(false);
                            if (profileId) {
                              router.push(`/profile/${profileId}/workouts/create`);
                            }
                          }}
                        >
                          <Plus className="h-4 w-4 text-slate-400" />
                          Create Workout
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* ── Content ── */}
            <div className="min-h-[400px] flex-1">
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
                  <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                    <Dumbbell className="h-10 w-10 text-slate-300" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    No workouts assigned
                  </h3>
                  <p className="text-sm text-slate-500">
                    {search
                      ? "No results match your search."
                      : "Add a program or workout to get started."}
                  </p>
                  {!search && (
                    <button
                      type="button"
                      onClick={() => setAddProgramOpen(true)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      Add Program
                    </button>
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
                      <div className="relative" ref={bulkStatusDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setBulkStatusDropdownOpen((o) => !o)}
                          disabled={updateStatusMutation.isPending}
                          className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50"
                        >
                          Mark as...
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        {bulkStatusDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setBulkStatusDropdownOpen(false)}
                            />
                            <div className="absolute left-0 z-20 mt-2 w-48 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  handleBulkStatusChange(true);
                                  setBulkStatusDropdownOpen(false);
                                }}
                                disabled={updateStatusMutation.isPending}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                <span>Mark Complete</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleBulkStatusChange(false);
                                  setBulkStatusDropdownOpen(false);
                                }}
                                disabled={updateStatusMutation.isPending}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-amber-50 disabled:opacity-50"
                              >
                                <XCircle className="h-4 w-4 text-amber-600" />
                                <span>Mark Incomplete</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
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
                            aria-label={
                              isAllPageSelected ? "Deselect all" : "Select all"
                            }
                          >
                            {isAllPageSelected ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                        </th>
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("workout-title")}
                        >
                          <div className="flex items-center gap-2">
                            Workout
                            {sort === "workout-title" &&
                              (sortBy === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("program-title")}
                        >
                          <div className="flex items-center gap-2">
                            Program
                            {sort === "program-title" &&
                              (sortBy === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-600">
                          Status
                        </th>
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("assigned-date")}
                        >
                          <div className="flex items-center gap-2">
                            Schedule Date
                            {sort === "assigned-date" &&
                              (sortBy === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-600">
                          Completed By
                        </th>
                        <th
                          className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                          onClick={() => handleSort("completed-at")}
                        >
                          <div className="flex items-center gap-2">
                            Completed Date
                            {sort === "completed-at" &&
                              (sortBy === "asc" ? (
                                <ChevronUp className="h-4 w-4 text-blue-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-blue-500" />
                              ))}
                          </div>
                        </th>
                        <th className="px-6 py-4 pr-6 text-left font-semibold text-slate-600">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {programs.map((item) => (
                        <tr
                          key={item.id}
                          className="group transition-all hover:bg-blue-50/30"
                        >
                          <td className="px-2 py-4 pl-4">
                            <button
                              type="button"
                              onClick={() => toggleSelection(item.id)}
                              className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                              aria-label={isSelected(item.id) ? "Deselect" : "Select"}
                            >
                              {isSelected(item.id) ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : null}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => {
                                if (item.workout?.id && profileId)
                                  router.push(
                                    `/profile/${profileId}/workouts/${item.workout.id}/program/${item.id}/edit`,
                                  );
                              }}
                              className="text-left font-medium text-slate-900 hover:text-blue-600"
                            >
                              {item.workout?.title ?? "—"}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {item.program?.title ?? "—"}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge completed={item.is_completed} />
                          </td>
                          <td className="px-6 py-4">
                            <DateCell
                              item={item}
                              editingDateId={editingDateId}
                              onEditDate={setEditingDateId}
                              onSaveDate={handleDateSave}
                              isSavingDate={updateDateMutation.isPending}
                            />
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {item.completed_by
                              ? `${item.completed_by.first_name} ${item.completed_by.last_name}`
                              : "—"}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {formatDate(item.completed_at)}
                          </td>
                          <td className="pl-0 py-4 pr-6 text-left">
                            <div className="flex transform items-center justify-start gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                              <button
                                type="button"
                                title={
                                  item.is_completed
                                    ? "Mark incomplete"
                                    : "Mark complete"
                                }
                                onClick={() =>
                                  handleRowStatusChange(item, !item.is_completed)
                                }
                                disabled={updateStatusMutation.isPending}
                                className={`flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                  item.is_completed
                                    ? "hover:bg-amber-50 hover:text-amber-600"
                                    : "hover:bg-emerald-50 hover:text-emerald-600"
                                }`}
                              >
                                {item.is_completed ? (
                                  <XCircle className="h-4 w-4" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => {
                                  if (item.workout?.id && profileId) {
                                    router.push(
                                      `/profile/${profileId}/workouts/${item.workout.id}/program/${item.id}/edit`,
                                    );
                                  }
                                }}
                                className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Duplicate"
                                onClick={() => handleDuplicate(item.id)}
                                className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Print"
                                onClick={() => handlePrint(item.id)}
                                disabled={printing}
                                className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                              >
                                <Printer className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Remove"
                                onClick={() => setDeleteConfirmId(item.id)}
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
                      <div className="relative" ref={bulkStatusDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setBulkStatusDropdownOpen((o) => !o)}
                          disabled={updateStatusMutation.isPending}
                          className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50"
                        >
                          Mark as...
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        {bulkStatusDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setBulkStatusDropdownOpen(false)}
                            />
                            <div className="absolute left-0 z-20 mt-2 w-48 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  handleBulkStatusChange(true);
                                  setBulkStatusDropdownOpen(false);
                                }}
                                disabled={updateStatusMutation.isPending}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                <span>Mark Complete</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleBulkStatusChange(false);
                                  setBulkStatusDropdownOpen(false);
                                }}
                                disabled={updateStatusMutation.isPending}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-amber-50 disabled:opacity-50"
                              >
                                <XCircle className="h-4 w-4 text-amber-600" />
                                <span>Mark Incomplete</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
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
                    {programs.map((item) => (
                      <div
                        key={item.id}
                        className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-2">
                            <button
                              type="button"
                              onClick={() => toggleSelection(item.id)}
                              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                              aria-label={isSelected(item.id) ? "Deselect" : "Select"}
                            >
                              {isSelected(item.id) ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : null}
                            </button>
                            <h3 className="truncate font-bold">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.workout?.id && profileId)
                                    router.push(
                                      `/profile/${profileId}/workouts/${item.workout.id}/program/${item.id}/edit`,
                                    );
                                }}
                                className="text-left text-slate-900 hover:text-blue-600"
                              >
                                {item.workout?.title ?? "—"}
                              </button>
                            </h3>
                          </div>
                        </div>
                        <div className="mt-4">
                          <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
                            <span className="font-bold">Program:</span>{" "}
                            {item.program?.title ?? "—"}
                          </p>
                          <div className="mt-1 flex h-8 items-center gap-2 text-xs text-slate-500">
                            <span className="font-bold">Schedule:</span>
                            <DateCell
                              item={item}
                              editingDateId={editingDateId}
                              onEditDate={setEditingDateId}
                              onSaveDate={handleDateSave}
                              isSavingDate={updateDateMutation.isPending}
                            />
                          </div>
                        </div>
                        <div className="mt-0 flex items-center justify-between border-t border-slate-100 pt-4">
                          <StatusBadge completed={item.is_completed} />
                          <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                            <button
                              type="button"
                              title={
                                item.is_completed ? "Mark incomplete" : "Mark complete"
                              }
                              onClick={() =>
                                handleRowStatusChange(item, !item.is_completed)
                              }
                              disabled={updateStatusMutation.isPending}
                              className={`rounded-lg p-2 text-slate-400 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                item.is_completed
                                  ? "hover:bg-amber-50 hover:text-amber-600"
                                  : "hover:bg-emerald-50 hover:text-emerald-600"
                              }`}
                            >
                              {item.is_completed ? (
                                <XCircle className="h-4 w-4" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => {
                                if (item.workout?.id && profileId) {
                                  router.push(
                                    `/profile/${profileId}/workouts/${item.workout.id}/program/${item.id}/edit`,
                                  );
                                }
                              }}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(item.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Print"
                              onClick={() => handlePrint(item.id)}
                              disabled={printing}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Remove"
                              onClick={() => setDeleteConfirmId(item.id)}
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
          </>
        )}

        {activeTab === "reference" && <ReferenceSection profileId={profileId} />}
      </div>

      {/* ── Delete confirm ── */}
      <ResponsiveModal
        open={deleteConfirmId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmId(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Remove Workout?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Remove this workout from the profile? This cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setDeleteConfirmId(null)}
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
              {deleteMutation.isPending ? "Removing..." : "Remove"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <AddProgramModal
        open={addProgramOpen}
        onClose={() => setAddProgramOpen(false)}
        profileId={profileId}
      />
      <AddWorkoutModal
        open={addWorkoutOpen}
        onClose={() => setAddWorkoutOpen(false)}
        profileId={profileId}
      />
    </div>
  );
}
