"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  LayoutGrid as GridIcon,
  List as ListIcon,
  Loader2,
  Pencil,
  Search,
} from "lucide-react";
import {
  useAccountTasksList,
  useAccountTask,
  DASHBOARD_TASKS_KEY,
  DASHBOARD_TASKS_STATS_KEY,
} from "@/hooks/use-dashboard";
import { useCompleteAccountTasks, useUpdateAccountTask } from "@/hooks/use-tasks";
import { useUsersList } from "@/hooks/use-users";
import { useProfilesList } from "@/hooks/use-profiles-list";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal";
import { TaskForm } from "@/components/tasks/task-form";
import {
  DASHBOARD_TASK_TYPES,
  DASHBOARD_TASK_STATUS,
  formatDashboardDate,
} from "@/helpers/dashboard";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { statusLabel, taskTypeLabel } from "@/helpers/tasks";
import type { TaskFormPayload } from "@/types/tasks";
import type {
  DashboardTasksPanelOpenFilter,
  DashboardTasksPanelProps,
} from "@/types/dashboard";

export function DashboardTasksPanel({
  accountId,
  weekRange,
  userIds = [],
}: DashboardTasksPanelProps) {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  // Filters
  const [taskType, setTaskType] = useState<string[]>([]);
  const [taskStatus, setTaskStatus] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [taskPage, setTaskPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [openFilter, setOpenFilter] = useState<DashboardTasksPanelOpenFilter>(null);
  const statusFilterRef = useRef<HTMLDivElement>(null);
  const typeFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openFilter) return;
    const handle = (e: MouseEvent) => {
      const activeEl =
        openFilter === "status" ? statusFilterRef.current : typeFilterRef.current;
      if (activeEl?.contains(e.target as Node)) return;
      setOpenFilter(null);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [openFilter]);

  const { data, isLoading, isError, refetch } = useAccountTasksList(accountId, {
    page: taskPage,
    limit,
    date_from: weekRange.from,
    date_to: weekRange.to,
    is_completed: taskStatus,
    types: taskType.length > 0 ? taskType : [],
    user_ids: userIds,
  });

  const completeTasksMutation = useCompleteAccountTasks(accountId);
  const updateTaskMutation = useUpdateAccountTask(accountId);

  // Edit modal
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const { data: editingTaskData, isLoading: editingTaskLoading } = useAccountTask(
    accountId,
    editingTaskId,
    taskModalOpen && !!editingTaskId,
  );

  const { data: usersData } = useUsersList();
  const { data: profilesListData } = useProfilesList({
    page: 1,
    perPage: 1000,
    tab: "active",
  });

  const staffOptions = useMemo(
    () =>
      (usersData?.data ?? []).map((u) => ({
        id: u.id,
        title: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email || "",
      })),
    [usersData],
  );

  const profileOptions = useMemo(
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

  const openEdit = (taskId: number) => {
    setEditingTaskId(taskId);
    setTaskModalOpen(true);
  };

  const handleTaskModalOpenChange = (open: boolean) => {
    if (!open) setEditingTaskId(null);
    setTaskModalOpen(open);
  };

  const handleSaveTask = (payload: TaskFormPayload) => {
    if (!editingTaskId || !editingTaskData) return;
    updateTaskMutation.mutate(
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
          queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_KEY] });
          queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_STATS_KEY] });
        },
      },
    );
  };

  const list = data?.list ?? [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const lastPage = pagination?.last_page ?? 1;
  const from = pagination?.from ?? (total === 0 ? 0 : (taskPage - 1) * limit + 1);
  const to = pagination?.to ?? Math.min(taskPage * limit, total);

  // Filter search client-side
  const filtered = search.trim()
    ? list.filter((t) =>
        [
          t.title,
          t.type,
          ...(t.profiles ?? []).map((p) => `${p.first_name} ${p.last_name}`),
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
      )
    : list;

  const handleComplete = (id: number) => {
    completeTasksMutation.mutate([id], {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_KEY] });
        queryClient.invalidateQueries({ queryKey: [DASHBOARD_TASKS_STATS_KEY] });
      },
    });
  };

  const toggleType = (val: string) => {
    setTaskType((prev) =>
      prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val],
    );
    setTaskPage(1);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">Tasks</h2>
          {total > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-900/5">
              {total} total
            </span>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Status filter */}
            <div className="relative" ref={statusFilterRef}>
              <button
                type="button"
                onClick={() => setOpenFilter((o) => (o === "status" ? null : "status"))}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  taskStatus !== null
                    ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                    : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                }`}
              >
                <Filter className="h-4 w-4 shrink-0" />
                <span>
                  {taskStatus === null
                    ? "Status"
                    : `Status: ${DASHBOARD_TASK_STATUS.find((s) => s.value === taskStatus)?.label ?? "Status"}`}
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
                    {DASHBOARD_TASK_STATUS.map((s) => {
                      const isSelected = taskStatus === s.value;
                      return (
                        <button
                          key={String(s.value)}
                          type="button"
                          onClick={() => {
                            setTaskStatus(s.value);
                            setTaskPage(1);
                            setOpenFilter(null);
                          }}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
                          >
                            {isSelected ? <Check className="h-3 w-3" /> : null}
                          </span>
                          <span className="font-medium text-slate-700">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {taskStatus !== null && (
                    <div className="border-t border-slate-100 px-2 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTaskStatus(null);
                          setTaskPage(1);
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
                onClick={() => setOpenFilter((o) => (o === "type" ? null : "type"))}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  taskType.length > 0
                    ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                    : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                }`}
              >
                <Filter className="h-4 w-4 shrink-0" />
                <span>
                  {taskType.length === 0 ? "Type" : `Type (${taskType.length})`}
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
                    {DASHBOARD_TASK_TYPES.filter((t) => t.value !== "").map((t) => {
                      const isSelected = taskType.includes(t.value);
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => toggleType(t.value)}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
                          >
                            {isSelected ? <Check className="h-3 w-3" /> : null}
                          </span>
                          <span className="truncate font-medium text-slate-700">
                            {t.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {taskType.length > 0 && (
                    <div className="border-t border-slate-100 px-2 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTaskType([]);
                          setTaskPage(1);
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
                onChange={(e) => setSearch(e.target.value)}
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
                  setTaskPage(1);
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
      <div className="min-h-100 flex-1">
        {isLoading ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 py-16">
            <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
            <p className="text-sm text-slate-500">Loading tasks…</p>
          </div>
        ) : isError ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-4 py-16 text-center">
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
        ) : filtered.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
              <CheckSquare className="h-10 w-10 text-slate-300" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {search.trim() ? "No tasks found" : "No tasks this week"}
            </h3>
            <p className="text-sm text-slate-500">
              {search.trim()
                ? "No results match your search."
                : "No tasks match your current filters for this week."}
            </p>
            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                Clear search
              </button>
            )}
          </div>
        ) : effectiveViewMode === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="px-6 py-3.5 font-semibold text-slate-600">Task</th>
                  <th className="px-6 py-3.5 font-semibold text-slate-600">Status</th>
                  <th className="px-6 py-3.5 font-semibold text-slate-600">Type</th>
                  <th className="hidden px-6 py-3.5 font-semibold text-slate-600 sm:table-cell">
                    Profile
                  </th>
                  <th className="hidden px-6 py-3.5 font-semibold text-slate-600 md:table-cell">
                    Due
                  </th>
                  <th className="px-6 py-3.5 pr-6 text-right font-semibold text-slate-600" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((task, idx) => {
                  const profiles = task.profiles ?? [];
                  return (
                    <tr
                      key={task.id}
                      className="group transition-colors hover:bg-slate-50/80"
                      style={{ animationDelay: `${idx * 30}ms` }}
                    >
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          {task.is_completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <Clock className="h-4 w-4 shrink-0 text-slate-300" />
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(task.id)}
                            className={`text-left hover:text-blue-600 ${task.is_completed ? "text-slate-400 line-through" : ""}`}
                          >
                            {task.title || "—"}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${task.is_completed === true ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10" : task.is_completed === false ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10" : "bg-slate-100 text-slate-600"}`}
                        >
                          {statusLabel(task.is_completed)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-sm text-slate-600">
                        {taskTypeLabel(task.type)}
                      </td>
                      <td className="hidden whitespace-nowrap px-6 py-3.5 text-sm text-slate-600 sm:table-cell">
                        {profiles.length > 0
                          ? profiles.map((p, i) => (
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
                      <td className="hidden whitespace-nowrap px-6 py-3.5 text-sm text-slate-600 md:table-cell">
                        {task.perform_at ? formatDashboardDate(task.perform_at) : "—"}
                      </td>
                      <td className="px-6 py-3.5 pr-6 text-right">
                        <div className="flex translate-x-1 transform items-center justify-end gap-1 opacity-100 transition-all md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                          {!task.is_completed && (
                            <button
                              type="button"
                              onClick={() => handleComplete(task.id)}
                              disabled={completeTasksMutation.isPending}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                              title="Mark complete"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(task.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            title="Edit task"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((task) => {
              const profiles = task.profiles ?? [];
              return (
                <div
                  key={task.id}
                  className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <CheckSquare className="h-4 w-4" />
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-medium ${task.is_completed === true ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10" : task.is_completed === false ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10" : "bg-slate-100 text-slate-600"}`}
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
                      {profiles.length > 0 && (
                        <>
                          {" · "}
                          {profiles.map((p, i) => (
                            <span key={p.id}>
                              {i > 0 && ", "}
                              <Link
                                href={`/profile/${p.id}/overview`}
                                className="underline-offset-2 hover:text-blue-600 hover:underline"
                              >
                                {[p.first_name, p.last_name].filter(Boolean).join(" ")}
                              </Link>
                            </span>
                          ))}
                        </>
                      )}
                    </p>
                    {task.perform_at && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        Due {formatDashboardDate(task.perform_at)}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-3">
                    {!task.is_completed && (
                      <button
                        type="button"
                        onClick={() => handleComplete(task.id)}
                        disabled={completeTasksMutation.isPending}
                        className="rounded-lg p-2 text-slate-400 opacity-100 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100"
                        title="Mark complete"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(task.id)}
                      className="rounded-lg p-2 text-slate-400 opacity-100 transition-colors hover:bg-blue-50 hover:text-blue-600 md:opacity-0 md:group-hover:opacity-100"
                      title="Edit task"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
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
              disabled={taskPage <= 1}
              onClick={() => taskPage > 1 && setTaskPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              type="button"
              disabled={taskPage >= lastPage}
              onClick={() => taskPage < lastPage && setTaskPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Edit task modal */}
      <ResponsiveModal open={taskModalOpen} onOpenChange={handleTaskModalOpenChange}>
        <ResponsiveModalContent className="md:max-w-lg">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Pencil className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Update Task</ResponsiveModalTitle>
            <ResponsiveModalDescription>Edit this task.</ResponsiveModalDescription>
          </ResponsiveModalHeader>
          {editingTaskId && editingTaskLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="relative">
                <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
            </div>
          ) : (
            <TaskForm
              key={
                editingTaskId && editingTaskData
                  ? `edit-${editingTaskData.id}`
                  : "edit-loading"
              }
              task={editingTaskId && editingTaskData ? editingTaskData : null}
              onSave={handleSaveTask}
              onClose={() => handleTaskModalOpenChange(false)}
              isSaving={
                updateTaskMutation.isPending || (!!editingTaskId && editingTaskLoading)
              }
              staffOptions={staffOptions}
              profileOptions={profileOptions}
            />
          )}
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
