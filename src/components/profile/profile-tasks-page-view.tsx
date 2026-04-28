"use client";

import { useParams } from "next/navigation";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  useProfileTasksList,
  useProfileTask,
  useCreateAccountTask,
  useUpdateAccountTask,
  useDeleteAccountTasks,
  useCompleteAccountTasks,
  toTasksApiDateTime,
} from "@/hooks/use-tasks";
import { useAccountId } from "@/hooks/use-account";
import { useProfileDetail } from "@/hooks/use-profile-detail";
import { useUsersList } from "@/hooks/use-users";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import type { MultiSelectOption } from "@/components/ui/multi-select-dropdown";
import {
  CheckSquare,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Search,
  List as ListIcon,
  LayoutGrid as GridIcon,
  AlertCircle,
  Filter,
  Check,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatDate, formatDateRangeLabel } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import {
  TASK_TABLE_COLUMNS,
  IS_COMPLETED_OPTIONS,
  TASK_TYPE_FILTER_OPTIONS,
  taskTypeLabel,
  getTaskProfileName,
  getCompletedByName,
  statusLabel,
  type TaskFormPayload,
} from "@/helpers/tasks";
import type { TaskItem } from "@/types/tasks";
import { TaskForm } from "@/components/tasks/task-form";

export function ProfileIdTasksPageView() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 2);
    d.setMonth(0);
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 2);
    d.setMonth(11);
    d.setDate(31);
    return d.toISOString().slice(0, 10);
  });
  const [isCompletedFilter, setIsCompletedFilter] = useState<"all" | "0" | "1">("all");
  const [typeFilters, setTypeFilters] = useState<string[]>([]);
  type OpenFilter = "type" | "status" | "date" | null;
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const typeFilterRef = useRef<HTMLDivElement>(null);
  const statusFilterRef = useRef<HTMLDivElement>(null);
  const dateRangeFilterRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const isMobile = useIsMobile();
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<number | null>(null);

  const clearTypeFilter = () => {
    setTypeFilters([]);
    setPage(1);
    setOpenFilter(null);
  };

  const toggleTypeFilter = (typeValue: string) => {
    setTypeFilters((prev) =>
      prev.includes(typeValue)
        ? prev.filter((t) => t !== typeValue)
        : [...prev, typeValue],
    );
    setPage(1);
  };

  const clearStatusFilter = () => {
    setIsCompletedFilter("all");
    setPage(1);
    setOpenFilter(null);
  };

  const clearDateRangeFilter = () => {
    const d = new Date();
    const from = new Date(d);
    from.setFullYear(from.getFullYear() - 2);
    from.setMonth(0);
    from.setDate(1);
    setDateFrom(from.toISOString().slice(0, 10));
    const to = new Date(d);
    to.setFullYear(to.getFullYear() + 2);
    to.setMonth(11);
    to.setDate(31);
    setDateTo(to.toISOString().slice(0, 10));
    setPage(1);
    setOpenFilter(null);
  };

  useEffect(() => {
    if (!openFilter) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const activeEl =
        openFilter === "type"
          ? typeFilterRef.current
          : openFilter === "status"
            ? statusFilterRef.current
            : dateRangeFilterRef.current;
      if (activeEl?.contains(target)) return;
      setOpenFilter(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openFilter]);

  const { isLoading: profileLoading, data: profileDetail } =
    useProfileDetail(profileId);
  const accountId = useAccountId(true);
  const { data: usersData } = useUsersList();
  const allUsers = useMemo(() => usersData?.data ?? [], [usersData?.data]);
  const assigneeOptions: MultiSelectOption[] = useMemo(
    () =>
      allUsers.map((u) => ({
        id: u.id,
        title: (u.name || `${u.first_name} ${u.last_name}` || u.email || "").trim(),
      })),
    [allUsers],
  );
  const staffUsers = useMemo(
    () => allUsers.filter((u) => (u.role ?? u.type) === "staff"),
    [allUsers],
  );

  const profileOptions = useMemo<MultiSelectOption[]>(() => {
    if (profileId == null || !profileDetail) return [];
    const name =
      `${profileDetail.first_name ?? ""} ${profileDetail.last_name ?? ""}`.trim() ||
      profileDetail.email ||
      String(profileId);
    return [{ id: profileId, title: name }];
  }, [profileId, profileDetail]);

  const dateFromApi = useMemo(
    () =>
      dateFrom
        ? toTasksApiDateTime(new Date(dateFrom + "T00:00:00"), false)
        : undefined,
    [dateFrom],
  );
  const dateToApi = useMemo(
    () =>
      dateTo ? toTasksApiDateTime(new Date(dateTo + "T00:00:00"), true) : undefined,
    [dateTo],
  );

  const {
    data: tasksData,
    isLoading: tasksLoading,
    isError: tasksError,
    refetch: refetchTasks,
  } = useProfileTasksList(profileId, {
    page,
    limit,
    search: search.trim(),
    date_from: dateFromApi,
    date_to: dateToApi,
    is_completed:
      isCompletedFilter === "all" ? undefined : isCompletedFilter === "1" ? 1 : 0,
    types: typeFilters.length > 0 ? typeFilters : undefined,
  });
  const { data: editingTask, isLoading: editingTaskLoading } = useProfileTask(
    profileId,
    editingTaskId,
    taskModalOpen && !!editingTaskId,
  );
  const createMutation = useCreateAccountTask(accountId);
  const updateMutation = useUpdateAccountTask(accountId);
  const deleteMutation = useDeleteAccountTasks(accountId);
  const completeMutation = useCompleteAccountTasks(accountId);

  const list = tasksData?.list ?? [];
  const pagination = tasksData?.pagination;
  const total = pagination?.total ?? 0;
  const lastPage = pagination?.last_page ?? 1;
  const from = pagination?.from ?? (total === 0 ? 0 : (page - 1) * limit + 1);
  const to = pagination?.to ?? Math.min(page * limit, total);

  const handleTaskModalOpenChange = (open: boolean) => {
    if (!open) setEditingTaskId(null);
    setTaskModalOpen(open);
  };

  const openCreate = () => {
    setEditingTaskId(null);
    setTaskModalOpen(true);
  };

  const openEdit = (taskId: number) => {
    setEditingTaskId(taskId);
    setTaskModalOpen(true);
  };

  const handleConfirmDelete = (taskId: number) => {
    setConfirmDeleteTaskId(taskId);
  };

  const handleExecuteDelete = () => {
    if (confirmDeleteTaskId == null || accountId == null) return;
    deleteMutation.mutate([confirmDeleteTaskId], {
      onSuccess: () => setConfirmDeleteTaskId(null),
    });
  };

  const handleComplete = (task: TaskItem) => {
    if (accountId == null || task.is_completed) return;
    completeMutation.mutate([task.id]);
  };

  const handleSaveTask = (payload: TaskFormPayload) => {
    if (editingTaskId && editingTask) {
      updateMutation.mutate(
        {
          id: editingTask.id,
          title: payload.title,
          type: payload.type,
          priority: payload.priority,
          description: payload.description,
          perform_at: payload.perform_at,
          is_completed: editingTask.is_completed ?? null,
          profiles: payload.profile_ids,
          users: payload.user_ids,
        },
        {
          onSuccess: () => {
            setTaskModalOpen(false);
            setEditingTaskId(null);
          },
        },
      );
    } else {
      if (profileId == null || accountId == null) return;
      createMutation.mutate(
        {
          title: payload.title,
          type: payload.type,
          priority: payload.priority,
          description: payload.description,
          perform_at: payload.perform_at,
          profiles: payload.profile_ids,
          users: payload.user_ids,
        },
        {
          onSuccess: () => {
            setTaskModalOpen(false);
            setEditingTaskId(null);
          },
        },
      );
    }
  };

  const taskFormKey = editingTaskId
    ? editingTask
      ? `edit-${editingTask.id}`
      : "edit-loading"
    : "create";
  const isTaskFormSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    (!!editingTaskId && editingTaskLoading);

  if (profileLoading) {
    return (
      <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
        <p className="mt-3 text-sm text-slate-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Tasks
            </h2>
            <button
              type="button"
              onClick={openCreate}
              disabled={createMutation.isPending || profileId == null}
              className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{createMutation.isPending ? "Saving…" : "Create task"}</span>
            </button>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Date range filter */}
              <div className="relative" ref={dateRangeFilterRef}>
                <button
                  type="button"
                  onClick={() => setOpenFilter((o) => (o === "date" ? null : "date"))}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100"
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span className="max-w-[180px] truncate">
                    {formatDateRangeLabel(dateFrom, dateTo)}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${openFilter === "date" ? "rotate-180" : ""}`}
                  />
                </button>
                {openFilter === "date" && (
                  <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Date range
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Show tasks within this range
                      </p>
                    </div>
                    <div className="space-y-3 p-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          From
                        </label>
                        <input
                          type="date"
                          value={dateFrom}
                          onChange={(e) => {
                            setDateFrom(e.target.value);
                            setPage(1);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          To
                        </label>
                        <input
                          type="date"
                          value={dateTo}
                          onChange={(e) => {
                            setDateTo(e.target.value);
                            setPage(1);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                    </div>
                    <div className="border-t border-slate-100 px-2 py-2">
                      <button
                        type="button"
                        onClick={clearDateRangeFilter}
                        className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                      >
                        Clear filter
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {/* Status filter */}
              <div className="relative" ref={statusFilterRef}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenFilter((o) => (o === "status" ? null : "status"))
                  }
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                    isCompletedFilter !== "all"
                      ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                      : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span>
                    {isCompletedFilter === "all"
                      ? "Status"
                      : `Status: ${IS_COMPLETED_OPTIONS.find((o) => o.value === isCompletedFilter)?.label ?? "Status"}`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${openFilter === "status" ? "rotate-180" : ""}`}
                  />
                </button>
                {openFilter === "status" && (
                  <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Filter by status
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">Open or completed</p>
                    </div>
                    <div className="py-1">
                      {IS_COMPLETED_OPTIONS.map((o) => {
                        const isSelected = isCompletedFilter === o.value;
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => {
                              setIsCompletedFilter(o.value as "all" | "0" | "1");
                              setPage(1);
                              setOpenFilter(null);
                            }}
                            className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                                isSelected
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              {isSelected ? <Check className="h-3 w-3" /> : null}
                            </span>
                            <span className="font-medium text-slate-700">
                              {o.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {isCompletedFilter !== "all" && (
                      <div className="border-t border-slate-100 px-2 py-2">
                        <button
                          type="button"
                          onClick={clearStatusFilter}
                          className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                        >
                          Clear filter
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {/* Type filter */}
              <div className="relative" ref={typeFilterRef}>
                <button
                  type="button"
                  onClick={() => setOpenFilter((o) => (o === "type" ? null : "type"))}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                    typeFilters.length > 0
                      ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                      : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span>
                    {typeFilters.length === 0 ? "Type" : `Type (${typeFilters.length})`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${openFilter === "type" ? "rotate-180" : ""}`}
                  />
                </button>
                {openFilter === "type" && (
                  <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Filter by type
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Show tasks for any selected type
                      </p>
                    </div>
                    <div className="max-h-56 overflow-y-auto py-1">
                      {TASK_TYPE_FILTER_OPTIONS.map((o) => {
                        const isSelected = typeFilters.includes(o.value);
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => toggleTypeFilter(o.value)}
                            className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                                isSelected
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              {isSelected ? <Check className="h-3 w-3" /> : null}
                            </span>
                            <span className="truncate font-medium text-slate-700">
                              {o.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {typeFilters.length > 0 && (
                      <div className="border-t border-slate-100 px-2 py-2">
                        <button
                          type="button"
                          onClick={clearTypeFilter}
                          className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                        >
                          Clear filter
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="ml-0 flex flex-1 flex-wrap items-center gap-2 sm:ml-auto sm:justify-end sm:gap-3">
              <div className="group relative h-10 w-full sm:w-52 md:w-64">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search..."
                  className="h-full w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-slate-400 hover:bg-slate-100 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:ring-offset-0"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden md:flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-md p-1.5 transition-colors ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                    title="List view"
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`rounded-md p-1.5 transition-colors ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                    title="Grid view"
                  >
                    <GridIcon className="h-4 w-4" />
                  </button>
                </div>
                <select
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:ring-offset-0"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {PER_PAGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </header>

        <div className="min-h-[400px] flex-1">
          {tasksLoading ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 py-16">
              <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
              <p className="text-sm text-slate-500">Loading tasks…</p>
            </div>
          ) : tasksError ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                <AlertCircle className="h-7 w-7 text-red-500" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Unable to load tasks
                </h3>
                <p className="text-sm text-slate-500">
                  Something went wrong. You can try again.
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetchTasks()}
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
              >
                Try again
              </button>
            </div>
          ) : list.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 py-24 text-center">
              <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                <CheckSquare className="h-10 w-10 text-slate-300" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {search.trim() ? "No tasks found" : "No tasks yet"}
              </h3>
              <p className="text-sm text-slate-500">
                {search.trim()
                  ? "No results match your search. Try a different query or clear filters."
                  : "You do not have tasks yet. Create your first task now."}
              </p>
              {search.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear search
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreate}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  Create task
                </button>
              )}
            </div>
          ) : effectiveViewMode === "list" ? (
            <div className="overflow-x-auto">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    {TASK_TABLE_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="px-6 py-3.5 font-semibold text-slate-600 first:pl-6"
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="px-6 py-3.5 pr-6 text-right font-semibold text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {list.map((task: TaskItem) => (
                    <tr
                      key={task.id}
                      className="group transition-colors hover:bg-slate-50/80"
                    >
                      <td className="min-w-[180px] px-6 py-3.5 pl-6">
                        <button
                          type="button"
                          onClick={() => openEdit(task.id)}
                          className="text-left font-medium text-slate-900 hover:text-blue-600"
                        >
                          {task.title || "—"}
                        </button>
                      </td>
                      <td className="min-w-[100px] px-6 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                            task.is_completed === true
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10"
                              : task.is_completed === false
                                ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {statusLabel(task.is_completed)}
                        </span>
                      </td>
                      <td className="min-w-[100px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {taskTypeLabel(task.type)}
                      </td>
                      <td className="min-w-[120px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {getTaskProfileName(task)}
                      </td>
                      <td className="min-w-[100px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {formatDate(task.perform_at)}
                      </td>
                      <td className="min-w-[100px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {formatDate(task.completed_at)}
                      </td>
                      <td className="min-w-[120px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {getCompletedByName(task)}
                      </td>
                      <td className="px-6 py-3.5 pr-6 text-right">
                        <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleComplete(task)}
                            disabled={!!task.is_completed || completeMutation.isPending}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
                            title={
                              task.is_completed
                                ? "Already completed"
                                : "Mark as completed"
                            }
                          >
                            <CheckSquare className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(task.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            title="Edit task"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(task.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Delete task"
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
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((task: TaskItem) => (
                <div
                  key={task.id}
                  className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <CheckSquare className="h-4 w-4" />
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                        task.is_completed === true
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10"
                          : task.is_completed === false
                            ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {statusLabel(task.is_completed)}
                    </span>
                  </div>
                  <div className="mt-3 min-w-0 flex-1">
                    <h3 className="font-semibold line-clamp-2">
                      <button
                        type="button"
                        onClick={() => openEdit(task.id)}
                        className="text-left text-slate-900 hover:text-blue-600"
                      >
                        {task.title || "—"}
                      </button>
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {taskTypeLabel(task.type)} · {getTaskProfileName(task)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Task date {formatDate(task.perform_at)}
                      {task.completed_at
                        ? ` · Done ${formatDate(task.completed_at)}`
                        : ""}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">
                      {getCompletedByName(task) !== "—"
                        ? `Completed by ${getCompletedByName(task)}`
                        : "Open"}
                    </span>
                    <div className="flex gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEdit(task.id)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        title="Edit task"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(task.id)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        title="Delete task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 sm:flex-row sm:px-6">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium text-slate-700">{from}</span>–
              <span className="font-medium text-slate-700">{to}</span> of{" "}
              <span className="font-medium text-slate-700">{total}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => page > 1 && setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => page < lastPage && setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ResponsiveModal
        open={confirmDeleteTaskId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteTaskId(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete Task?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this task? This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setConfirmDeleteTaskId(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteDelete}
              disabled={deleteMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete Task"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal open={taskModalOpen} onOpenChange={handleTaskModalOpenChange}>
        <ResponsiveModalContent className="md:max-w-lg">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              {editingTaskId ? (
                <Pencil className="h-6 w-6" />
              ) : (
                <Plus className="h-6 w-6" />
              )}
            </div>
            <ResponsiveModalTitle>
              {editingTaskId ? "Update" : "Create"} Task
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {editingTaskId
                ? "Edit this task."
                : "Create a new task for this profile."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <TaskForm
            key={taskFormKey}
            task={editingTaskId && editingTask ? editingTask : null}
            onSave={handleSaveTask}
            onClose={() => handleTaskModalOpenChange(false)}
            isSaving={isTaskFormSaving}
            staffOptions={assigneeOptions}
            profileOptions={profileOptions}
            lockedProfileId={profileId}
          />
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
