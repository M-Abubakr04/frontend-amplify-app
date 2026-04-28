"use client";

import { useMemo, useState } from "react";
import { useAccountId } from "@/hooks/use-account";
import { useUser } from "@/hooks/use-user";
import {
  useAccountTasksStatistics,
  useAccountEventsStatistics,
} from "@/hooks/use-dashboard";
import { useGroupsList } from "@/hooks/use-groups";
import { useUsersList } from "@/hooks/use-users";
import { DashboardStatCards } from "@/components/dashboard/stat-cards";
import { DashboardTasksPanel } from "@/components/dashboard/tasks-panel";
import { DashboardEventsPanel } from "@/components/dashboard/events-panel";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { canAccessFeature } from "@/helpers/feature-permissions";
import {
  getDashboardWeekRange,
  getDashboardTodayRange,
  getGreeting,
  getTodayLabel,
} from "@/helpers/dashboard";

export function DashboardMainPageView() {
  const accountId = useAccountId();
  const { data: userData } = useUser();
  const user = userData?.data;
  const role = user?.roles;
  const canUseGroupFilter = canAccessFeature(role, "dashboard.group_dropdown");
  const canUseUserFilter = canAccessFeature(role, "dashboard.user_dropdown");

  const [groupFilter, setGroupFilter] = useState<number | null>(null);
  const [staffFilter, setStaffFilter] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<"tasks" | "events">("events");

  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();

  const groups = groupsData?.data ?? [];
  // All staff/supervisor/admin users
  const allStaff = useMemo(() => usersData?.data ?? [], [usersData?.data]);

  // When a group is selected, filter users to those in that group
  const visibleUsers = useMemo(() => {
    if (groupFilter == null) return allStaff;
    return allStaff.filter((u) => (u.groups ?? []).includes(groupFilter));
  }, [allStaff, groupFilter]);

  // When group changes, clear staff selection if that staff is not in the new group
  const handleGroupChange = (gid: number | null) => {
    setGroupFilter(gid);
    if (staffFilter != null && gid != null) {
      const stillInGroup = allStaff
        .find((u) => u.id === staffFilter)
        ?.groups?.includes(gid);
      if (!stillInGroup) setStaffFilter(null);
    }
  };

  /**
   * Compute effective user_ids[] for API:
   * - Specific user selected → [staffFilter]
   * - Group selected, no specific user → all user IDs in that group
   * - Neither → [] (no filter = all)
   */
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

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "there";

  const weekRange = useMemo(() => getDashboardWeekRange(), []);
  const todayRange = useMemo(() => getDashboardTodayRange(), []);

  const {
    data: taskStats,
    isLoading: taskStatsLoading,
    isFetching: taskStatsFetching,
  } = useAccountTasksStatistics(
    accountId,
    weekRange.from,
    weekRange.to,
    effectiveUserIds,
  );
  const {
    data: eventStats,
    isLoading: eventStatsLoading,
    isFetching: eventStatsFetching,
  } = useAccountEventsStatistics(
    accountId,
    weekRange.from,
    weekRange.to,
    effectiveUserIds,
  );

  const statsLoading =
    taskStatsLoading || eventStatsLoading || taskStatsFetching || eventStatsFetching;

  // API may return { data: {...} } or the object directly — handle both
  const tsData = useMemo(() => {
    const raw = taskStats as Record<string, unknown> | undefined;
    if (!raw) return {};
    if (raw.data && typeof raw.data === "object")
      return raw.data as Record<string, unknown>;
    return raw;
  }, [taskStats]);

  const esData = useMemo(() => {
    const raw = eventStats as Record<string, unknown> | undefined;
    if (!raw) return {};
    if (raw.data && typeof raw.data === "object")
      return raw.data as Record<string, unknown>;
    return raw;
  }, [eventStats]);

  return (
    <div className="flex min-w-0 flex-1 flex-col pb-10">
      {/* Page header: greeting + filters */}
      <div className="flex flex-col gap-4 px-4 pt-8 md:px-8 lg:px-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            {getGreeting(displayName)} 👋
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">{getTodayLabel()}</p>
        </div>

        {/* Filters */}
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

      {/* Stat cards */}
      <div className="mt-6  px-4 md:px-8">
        <DashboardStatCards tsData={tsData} esData={esData} isLoading={statsLoading} />
      </div>

      {/* Mobile Events/Tasks toggle */}
      <div className="px-4 mt-4 lg:hidden">
        <div className="flex w-full gap-1 rounded-xl bg-slate-100/80 p-1">
          <button
            onClick={() => setMobileTab("events")}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all duration-200 ${
              mobileTab === "events"
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
            }`}
          >
            Events
          </button>
          <button
            onClick={() => setMobileTab("tasks")}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all duration-200 ${
              mobileTab === "tasks"
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
            }`}
          >
            Tasks
          </button>
        </div>
      </div>

      {/* Tasks + Events */}
      <div className="grid grid-cols-1 gap-6 px-4 md:px-8 lg:grid-cols-5 lg:px-10">
        <div
          className={
            mobileTab === "tasks" ? "lg:col-span-3" : "hidden lg:block lg:col-span-3"
          }
        >
          <DashboardTasksPanel
            accountId={accountId}
            weekRange={weekRange}
            userIds={effectiveUserIds}
          />
        </div>
        <div
          className={
            mobileTab === "events" ? "lg:col-span-2" : "hidden lg:block lg:col-span-2"
          }
        >
          <DashboardEventsPanel
            accountId={accountId}
            weekRange={weekRange}
            todayRange={todayRange}
            userIds={effectiveUserIds}
          />
        </div>
      </div>
    </div>
  );
}
