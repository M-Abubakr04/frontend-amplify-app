"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid as GridIcon,
  List as ListIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useAccountId } from "@/hooks/use-account";
import { useUser } from "@/hooks/use-user";
import { useGroupsList } from "@/hooks/use-groups";
import { useUsersList } from "@/hooks/use-users";
import { useProfilesList } from "@/hooks/use-profiles-list";
import {
  useAccountTasksList,
  useAccountTask,
  DASHBOARD_TASKS_KEY,
  DASHBOARD_TASKS_STATS_KEY,
} from "@/hooks/use-dashboard";
import {
  useCreateAccountTask,
  useUpdateAccountTask,
  useDeleteAccountTasks,
  useCompleteAccountTasks,
  toTasksApiDateTime,
} from "@/hooks/use-tasks";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { TaskForm } from "@/components/tasks/task-form";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatDate, formatDateRangeLabel } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import {
  TASK_TABLE_COLUMNS,
  IS_COMPLETED_OPTIONS,
  TASK_TYPE_FILTER_OPTIONS,
  taskTypeLabel,
  getCompletedByName,
  statusLabel,
} from "@/helpers/tasks";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { canAccessFeature } from "@/helpers/feature-permissions";
import type { TaskFormPayload } from "@/types/tasks";
import type { TasksOpenFilter } from "@/types/dashboard";
import type { MultiSelectOption } from "@/components/ui/multi-select-dropdown";

export function DashboardTasksPageView() {
  const accountId = useAccountId();
  const { data: userData } = useUser();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const role = userData?.data?.roles;
  const canUseGroupFilter = canAccessFeature(role, "dashboard.group_dropdown");
  const canUseUserFilter = canAccessFeature(role, "dashboard.user_dropdown");

  // ── Groups + Users filter ──────────────────────────────────────────────────
  const [groupFilter, setGroupFilter] = useState<number | null>(null);
  const [staffFilter, setStaffFilter] = useState<number | null>(null);
  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();
  const groups = groupsData?.data ?? [];
  const allStaff = useMemo(() => usersData?.data ?? [], [usersData?.data]);

  const visibleUsers = useMemo(() => {
    if (groupFilter == null) return allStaff;
    return allStaff.filter((u) => (u.groups ?? []).includes(groupFilter));
  }, [allStaff, groupFilter]);

  const handleGroupChange = (gid: number | null) => {
    setGroupFilter(gid);
    if (staffFilter != null && gid != null) {
      const stillInGroup = allStaff
        .find((u) => u.id === staffFilter)
        ?.groups?.includes(gid);
      if (!stillInGroup) setStaffFilter(null);
    }
  };

  const effectiveUserIds = useMemo<number[]>(() => {
    if (staffFilter != null) return [staffFilter];
    if (groupFilter != null) return visibleUsers.map((u) => u.id);
    return [];
  }, [staffFilter, groupFilter, visibleUsers]);

  const groupOptions = useMemo(
    () => groups.map((g) => ({ id: g.id, label: g.name })),
    [groups],
  );
  const userOptions = useMemo(
    () =>
      visibleUsers.map((u) => ({
        id: u.id,
        label:
          u.name ||
          `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() ||
          u.email ||
          "",
      })),
    [visibleUsers],
  );

  // ── Task list state ────────────────────────────────────────────────────────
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
  const [openFilter, setOpenFilter] = useState<TasksOpenFilter>(null);
  const typeFilterRef = useRef<HTMLDivElement>(null);
  const statusFilterRef = useRef<HTMLDivElement>(null);
  const dateRangeFilterRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  // ── Modals ────────────────────────────────────────────────────────────────
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<number | null>(null);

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

  // ── Date conversion ───────────────────────────────────────────────────────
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

  // ── Data ──────────────────────────────────────────────────────────────────
  const {
    data: tasksData,
    isLoading,
    isError,
    refetch,
  } = useAccountTasksList(accountId, {
    page,
    limit,
    search: search.trim(),
    date_from: dateFromApi,
    date_to: dateToApi,
    is_completed:
      isCompletedFilter === "all" ? undefined : isCompletedFilter === "1" ? 1 : 0,
    types: typeFilters.length > 0 ? typeFilters : undefined,
    user_ids: effectiveUserIds,
  });

  const { data: editingTaskData, isLoading: editingTaskLoading } = useAccountTask(
    accountId,
    editingTaskId,
    taskModalOpen && !!editingTaskId,
  );

  const list = tasksData?.list ?? [];
  const pagination = tasksData?.pagination;
  const total = pagination?.total ?? 0;
  const lastPage = pagination?.last_page ?? 1;
  const from = pagination?.from ?? (total === 0 ? 0 : (page - 1) * limit + 1);
  const to = pagination?.to ?? Math.min(page * limit, total);

  // ── Mutations ────────────────────────────────────────────────────────────
  const createMutation = useCreateAccountTask(accountId);
  const updateMutation = useUpdateAccountTask(accountId);
  const deleteMutation = useDeleteAccountTasks(accountId);
  const completeMutation = useCompleteAccountTasks(accountId);

  const invalidateDashboard = () => {
    queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_KEY] });
    queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_STATS_KEY] });
  };

  // ── Staff options for TaskForm ────────────────────────────────────────────
  const assigneeOptions = useMemo<MultiSelectOption[]>(
    () =>
      allStaff.map((u) => ({
        id: u.id,
        title:
          u.name ||
          `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() ||
          u.email ||
          "",
      })),
    [allStaff],
  );

  // ── Profile options for TaskForm ──────────────────────────────────────────
  const { data: profilesListData } = useProfilesList({
    page: 1,
    perPage: 1000,
    tab: "active",
  });
  const profileOptions = useMemo<MultiSelectOption[]>(
    () =>
      (profilesListData?.data?.profiles ?? []).map((p) => ({
        id: p.profile_id,
        title:
          `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() ||
          p.email ||
          String(p.profile_id),
      })),
    [profilesListData],
  );

  // ── Handlers ─────────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditingTaskId(null);
    setTaskModalOpen(true);
  };

  const openEdit = (taskId: number) => {
    setEditingTaskId(taskId);
    setTaskModalOpen(true);
  };

  const handleTaskModalOpenChange = (open: boolean) => {
    if (!open) setEditingTaskId(null);
    setTaskModalOpen(open);
  };

  const handleComplete = (taskId: number, isCompleted: boolean | null | undefined) => {
    if (accountId == null || isCompleted) return;
    completeMutation.mutate([taskId], { onSuccess: invalidateDashboard });
  };

  const handleExecuteDelete = () => {
    if (confirmDeleteTaskId == null || accountId == null) return;
    deleteMutation.mutate([confirmDeleteTaskId], {
      onSuccess: () => {
        setConfirmDeleteTaskId(null);
        invalidateDashboard();
      },
    });
  };

  const handleSaveTask = (payload: TaskFormPayload) => {
    if (editingTaskId && editingTaskData) {
      updateMutation.mutate(
        {
          id: editingTaskData.id,
          title: payload.title,
          type: payload.type,
          priority: payload.priority,
          description: payload.description,
          perform_at: payload.perform_at,
          is_completed: editingTaskData.is_completed ?? null,
          users: payload.user_ids,
          profiles: payload.profile_ids,
        },
        {
          onSuccess: () => {
            handleTaskModalOpenChange(false);
            invalidateDashboard();
          },
        },
      );
    } else {
      if (accountId == null) return;
      createMutation.mutate(
        {
          title: payload.title,
          type: payload.type,
          priority: payload.priority,
          description: payload.description,
          perform_at: payload.perform_at,
          users: payload.user_ids,
          profiles: payload.profile_ids,
        },
        {
          onSuccess: () => {
            handleTaskModalOpenChange(false);
            invalidateDashboard();
          },
        },
      );
    }
  };

  const toggleTypeFilter = (typeValue: string) => {
    setTypeFilters((prev) =>
      prev.includes(typeValue)
        ? prev.filter((t) => t !== typeValue)
        : [...prev, typeValue],
    );
    setPage(1);
  };

  const clearDateRangeFilter = () => {
    const d = new Date();
    const f = new Date(d);
    f.setFullYear(f.getFullYear() - 2);
    f.setMonth(0);
    f.setDate(1);
    setDateFrom(f.toISOString().slice(0, 10));
    const t = new Date(d);
    t.setFullYear(t.getFullYear() + 2);
    t.setMonth(11);
    t.setDate(31);
    setDateTo(t.toISOString().slice(0, 10));
    setPage(1);
    setOpenFilter(null);
  };

  const taskFormKey = editingTaskId
    ? editingTaskData
      ? `edit-${editingTaskData.id}`
      : "edit-loading"
    : "create";
  const isTaskFormSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    (!!editingTaskId && editingTaskLoading);

  return (
    <div className="flex min-w-0 flex-1 flex-col pb-10">
      {/* Page header: title + group/user filters */}
      <div className="flex flex-col gap-4 px-4 pt-8 sm:flex-row sm:items-end sm:justify-between md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Tasks</h1>
        {(canUseGroupFilter || canUseUserFilter) && (
          <div className="flex flex-wrap items-center gap-3 pb-1">
            {canUseGroupFilter && (
              <SearchableDropdown
                options={groupOptions}
                value={groupFilter}
                onChange={handleGroupChange}
                placeholder="All Groups"
                title="Groups"
              />
            )}
            {canUseUserFilter && (
              <SearchableDropdown
                options={userOptions}
                value={staffFilter}
                onChange={setStaffFilter}
                placeholder="All Users"
                title="Users"
                align="right"
              />
            )}
          </div>
        )}
      </div>

      {/* Task panel */}
      <div className="mt-6 flex flex-1 flex-col px-4 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <header className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                All Tasks
              </h2>
              <button
                type="button"
                onClick={openCreate}
                disabled={createMutation.isPending}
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
                    onClick={() =>
                      setOpenFilter((o: TasksOpenFilter) =>
                        o === "date" ? null : "date",
                      )
                    }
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
                    <div
                      role="dialog"
                      aria-label="Filter by date"
                      className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
                    >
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
                      setOpenFilter((o: TasksOpenFilter) =>
                        o === "status" ? null : "status",
                      )
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${isCompletedFilter !== "all" ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60" : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"}`}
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
                    <div
                      role="dialog"
                      aria-label="Filter by status"
                      className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Filter by status
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Open or completed
                        </p>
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
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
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
                            onClick={() => {
                              setIsCompletedFilter("all");
                              setPage(1);
                              setOpenFilter(null);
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
                {/* Type filter */}
                <div className="relative" ref={typeFilterRef}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFilter((o: TasksOpenFilter) =>
                        o === "type" ? null : "type",
                      )
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${typeFilters.length > 0 ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60" : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"}`}
                  >
                    <Filter className="h-4 w-4 shrink-0" />
                    <span>
                      {typeFilters.length === 0
                        ? "Type"
                        : `Type (${typeFilters.length})`}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${openFilter === "type" ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openFilter === "type" && (
                    <div
                      role="dialog"
                      aria-label="Filter by type"
                      className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
                    >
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
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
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
                            onClick={() => {
                              setTypeFilters([]);
                              setPage(1);
                              setOpenFilter(null);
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
              </div>

              {/* Search + view toggle + per-page */}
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
                    placeholder="Search tasks..."
                    className="h-full w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-slate-400 hover:bg-slate-100 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden h-10 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 md:flex">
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
                    className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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

          {/* Body */}
          <div className="min-h-[400px] flex-1">
            {isLoading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 py-16">
                <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
                <p className="text-sm text-slate-500">Loading tasks…</p>
              </div>
            ) : isError ? (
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
                  onClick={() => refetch()}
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
                    ? "No results match your search."
                    : "No tasks match your current filters."}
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
                <table className="w-full min-w-[900px] text-left text-sm">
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
                    {list.map((task) => (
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
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${task.is_completed === true ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10" : task.is_completed === false ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10" : "bg-slate-100 text-slate-600"}`}
                          >
                            {statusLabel(task.is_completed)}
                          </span>
                        </td>
                        <td className="min-w-[100px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                          {taskTypeLabel(task.type)}
                        </td>
                        <td className="min-w-[120px] whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                          {(task.profiles ?? []).length > 0
                            ? (task.profiles ?? []).map((p, i) => (
                                <span key={p.id}>
                                  {i > 0 && ", "}
                                  <Link
                                    href={`/profile/${p.id}/overview`}
                                    className="underline-offset-2 hover:text-blue-600 hover:underline"
                                  >
                                    {[p.first_name, p.last_name]
                                      .filter(Boolean)
                                      .join(" ")}
                                  </Link>
                                </span>
                              ))
                            : "—"}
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
                              onClick={() => handleComplete(task.id, task.is_completed)}
                              disabled={
                                !!task.is_completed || completeMutation.isPending
                              }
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
                              onClick={() => setConfirmDeleteTaskId(task.id)}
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
                {list.map((task) => (
                  <div
                    key={task.id}
                    className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <CheckSquare className="h-4 w-4" />
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${task.is_completed === true ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10" : task.is_completed === false ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10" : "bg-slate-100 text-slate-600"}`}
                      >
                        {statusLabel(task.is_completed)}
                      </span>
                    </div>
                    <div className="mt-3 min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-semibold">
                        <button
                          type="button"
                          onClick={() => openEdit(task.id)}
                          className="text-left text-slate-900 hover:text-blue-600"
                        >
                          {task.title || "—"}
                        </button>
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {taskTypeLabel(task.type)}
                        {(task.profiles ?? []).length > 0 && (
                          <>
                            {" · "}
                            {(task.profiles ?? []).map((p, i) => (
                              <span key={p.id}>
                                {i > 0 && ", "}
                                <Link
                                  href={`/profile/${p.id}/overview`}
                                  className="underline-offset-2 hover:text-blue-600 hover:underline"
                                >
                                  {[p.first_name, p.last_name]
                                    .filter(Boolean)
                                    .join(" ")}
                                </Link>
                              </span>
                            ))}
                          </>
                        )}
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
                          onClick={() => setConfirmDeleteTaskId(task.id)}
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

          {/* Pagination */}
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
      </div>

      {/* Delete confirm modal */}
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

      {/* Create / Edit task modal */}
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
              {editingTaskId ? "Edit this task." : "Create a new task."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <TaskForm
            key={taskFormKey}
            task={editingTaskId && editingTaskData ? editingTaskData : null}
            onSave={handleSaveTask}
            onClose={() => handleTaskModalOpenChange(false)}
            isSaving={isTaskFormSaving}
            staffOptions={assigneeOptions}
            profileOptions={profileOptions}
          />
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
