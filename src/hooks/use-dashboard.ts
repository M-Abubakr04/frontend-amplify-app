"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type {
  DashboardEventsListParams,
  DashboardEventsStatisticsResponse,
  DashboardTasksListParams,
  DashboardTasksStatisticsResponse,
} from "@/types/dashboard";
import type { TaskItem, TasksListResponse } from "@/types/tasks";
import type { CalendarEvent, EventsListResponse } from "@/types/events";

const V2_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
};

export const DASHBOARD_TASKS_KEY = "dashboard-tasks-list";
export const DASHBOARD_EVENTS_KEY = "dashboard-events-list";
export const DASHBOARD_TASKS_STATS_KEY = "dashboard-tasks-statistics";
export const DASHBOARD_EVENTS_STATS_KEY = "dashboard-events-statistics";

/** GET /accounts/:id/tasks (v2) – account-level tasks list for dashboard */
export function useAccountTasksList(
  accountId: number | null,
  params: DashboardTasksListParams = {},
) {
  const id = accountId == null ? null : String(accountId);
  const {
    page = 1,
    limit = 10,
    sort_field = "",
    sort_direction = "asc",
    date_from,
    date_to,
    is_completed,
    types: typesFilter = [],
    user_ids = [],
    search = "",
  } = params;

  return useQuery({
    queryKey: [
      DASHBOARD_TASKS_KEY,
      id,
      page,
      limit,
      sort_field,
      sort_direction,
      date_from,
      date_to,
      is_completed,
      typesFilter,
      user_ids,
      search,
    ],
    queryFn: async () => {
      if (!id) throw new Error("Account id required");
      const requestParams: Record<string, unknown> = {
        page,
        limit,
        ...(sort_field ? { sort_field, sort_direction } : {}),
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
        ...(is_completed !== undefined && is_completed !== null
          ? { is_completed }
          : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      };
      if (typesFilter.length > 0) {
        requestParams["types[]"] = typesFilter;
      }
      if (user_ids.length > 0) {
        requestParams["user_ids[]"] = user_ids;
      }
      const res = await apiClient.get<TasksListResponse>(`/accounts/${id}/tasks`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null,
  });
}

/** GET /accounts/:id/tasks/statistics (v2) – open/closed task counts */
export function useAccountTasksStatistics(
  accountId: number | null,
  date_from?: string,
  date_to?: string,
  user_ids: number[] = [],
) {
  const id = accountId == null ? null : String(accountId);
  return useQuery({
    queryKey: [DASHBOARD_TASKS_STATS_KEY, id, date_from, date_to, user_ids],
    queryFn: async () => {
      if (!id) throw new Error("Account id required");
      const requestParams: Record<string, unknown> = {
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
      };
      if (user_ids.length > 0) {
        requestParams["user_ids[]"] = user_ids;
      }
      const res = await apiClient.get<DashboardTasksStatisticsResponse>(
        `/accounts/${id}/tasks/statistics`,
        { params: requestParams, ...V2_CONFIG },
      );
      return res.data;
    },
    enabled: id != null,
  });
}

/** GET /accounts/:id/events (v2) – account-level events list for dashboard */
export function useAccountEventsList(
  accountId: number | null,
  params: DashboardEventsListParams = {},
) {
  const id = accountId == null ? null : String(accountId);
  const {
    page = 1,
    limit = 20,
    sort_field = "",
    sort_direction = "asc",
    date_from,
    date_to,
    is_completed,
    user_ids = [],
  } = params;

  return useQuery({
    queryKey: [
      DASHBOARD_EVENTS_KEY,
      id,
      page,
      limit,
      sort_field,
      sort_direction,
      date_from,
      date_to,
      is_completed,
      user_ids,
    ],
    queryFn: async () => {
      if (!id) throw new Error("Account id required");
      const requestParams: Record<string, unknown> = {
        page,
        limit,
        ...(sort_field ? { sort_field, sort_direction } : {}),
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
        ...(is_completed !== undefined && is_completed !== null
          ? { is_completed }
          : {}),
      };
      if (user_ids.length > 0) {
        requestParams["user_ids[]"] = user_ids;
      }
      const res = await apiClient.get<EventsListResponse>(`/accounts/${id}/events`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null,
  });
}

/** GET /accounts/:id/tasks/:taskId (v2) – single task for edit */
export function useAccountTask(
  accountId: number | null,
  taskId: number | null,
  enabled: boolean,
) {
  const id = accountId == null ? null : String(accountId);
  return useQuery({
    queryKey: ["dashboard-task-single", id, taskId],
    queryFn: async () => {
      if (!id || taskId == null) throw new Error("Account id and task id required");
      const res = await apiClient.get<{ data?: TaskItem; single?: TaskItem }>(
        `/accounts/${id}/tasks/${taskId}`,
        V2_CONFIG,
      );
      return res.data?.single ?? res.data?.data;
    },
    enabled: Boolean(id && taskId != null && enabled),
  });
}

/** GET /accounts/:id/events (v2) – all events (no limit) for FullCalendar view */
export function useAccountEventsAll(
  accountId: number | null,
  params: { date_from?: string; date_to?: string; user_ids?: number[] } = {},
) {
  const id = accountId == null ? null : String(accountId);
  const { date_from, date_to, user_ids = [] } = params;
  return useQuery({
    queryKey: [DASHBOARD_EVENTS_KEY, id, "all", date_from, date_to, user_ids],
    queryFn: async () => {
      if (!id) throw new Error("Account id required");
      const requestParams: Record<string, unknown> = {
        page: 1,
        limit: 500,
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
      };
      if (user_ids.length > 0) {
        requestParams["user_ids[]"] = user_ids;
      }
      const res = await apiClient.get<EventsListResponse>(`/accounts/${id}/events`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null,
  });
}

/** GET /accounts/:id/events/:eventId (v2) – single event for edit */
export function useAccountEvent(
  accountId: number | null,
  eventId: number | null,
  enabled: boolean,
) {
  const id = accountId == null ? null : String(accountId);
  return useQuery({
    queryKey: ["dashboard-event-single", id, eventId],
    queryFn: async () => {
      if (!id || eventId == null) throw new Error("Account id and event id required");
      const res = await apiClient.get<{ data?: CalendarEvent; single?: CalendarEvent }>(
        `/accounts/${id}/events/${eventId}`,
        V2_CONFIG,
      );
      return res.data?.single ?? res.data?.data;
    },
    enabled: Boolean(id && eventId != null && enabled),
  });
}

/** GET /accounts/:id/events/statistics (v2) – open/closed event counts */
export function useAccountEventsStatistics(
  accountId: number | null,
  date_from?: string,
  date_to?: string,
  user_ids: number[] = [],
) {
  const id = accountId == null ? null : String(accountId);
  return useQuery({
    queryKey: [DASHBOARD_EVENTS_STATS_KEY, id, date_from, date_to, user_ids],
    queryFn: async () => {
      if (!id) throw new Error("Account id required");
      const requestParams: Record<string, unknown> = {
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
      };
      if (user_ids.length > 0) {
        requestParams["user_ids[]"] = user_ids;
      }
      const res = await apiClient.get<DashboardEventsStatisticsResponse>(
        `/accounts/${id}/events/statistics`,
        { params: requestParams, ...V2_CONFIG },
      );
      return res.data;
    },
    enabled: id != null,
  });
}
