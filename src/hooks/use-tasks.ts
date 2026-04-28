"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  CreateTaskPayload,
  ProfileTasksListParams,
  TaskItem,
  TasksListResponse,
  UpdateTaskPayload,
} from "@/types/tasks";
import { apiClient } from "@/lib/api-client";

const PROFILE_TASKS_LIST_KEY = "profile-tasks-list";

/** Request config for v2 API (same pattern as use-users.ts) */
const V2_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
};

/** Format date for API: MM/DD/YYYY HH:mm:ss (from: 19:00:00, to: 18:59:59 per API) */
export function toTasksApiDateTime(d: Date, isDateTo: boolean): string {
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const year = d.getFullYear();
  if (isDateTo) return `${month}/${day}/${year} 18:59:59`;
  return `${month}/${day}/${year} 19:00:00`;
}

/** GET /profiles/:id/tasks (v2 base URL) – list */
export function useProfileTasksList(
  profileId: number | string | null,
  params: ProfileTasksListParams = {},
) {
  const id = profileId == null ? null : String(profileId);
  const {
    page = 1,
    limit = 10,
    search = "",
    date_from,
    date_to,
    is_completed,
    types: typesFilter = [],
  } = params;
  return useQuery({
    queryKey: [
      PROFILE_TASKS_LIST_KEY,
      id,
      page,
      limit,
      search,
      date_from,
      date_to,
      is_completed,
      typesFilter,
    ],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const requestParams: Record<string, unknown> = {
        page,
        limit,
        search: search.trim() || "",
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
        ...(is_completed !== undefined && is_completed !== null
          ? { is_completed }
          : {}),
      };
      if (typesFilter.length > 0) {
        (requestParams as Record<string, unknown>)["types[]"] = typesFilter;
      }
      const res = await apiClient.get<TasksListResponse>(`/profiles/${id}/tasks`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profiles/:id/tasks/:taskId (v2 base URL) – single task (for edit) */
export function useProfileTask(
  profileId: number | string | null,
  taskId: number | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-task", id, taskId],
    queryFn: async () => {
      if (!id || taskId == null) throw new Error("Profile id and task id required");
      const res = await apiClient.get<{
        data?: TaskItem;
        single?: TaskItem;
      }>(`/profiles/${id}/tasks/${taskId}`, V2_CONFIG);
      // v2 returns either { data: TaskItem } or { single: TaskItem }
      return res.data?.single ?? res.data?.data;
    },
    enabled: Boolean(id && taskId != null && enabled),
  });
}

/** POST /accounts/:accountId/tasks (v2 base URL) – create (account scoped) */
export function useCreateAccountTask(accountId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateTaskPayload) => {
      if (accountId == null) throw new Error("Account id required for create");
      await apiClient.post(`/accounts/${accountId}/tasks`, data, V2_CONFIG);
    },
    onSuccess: (_, variables) => {
      const profileIds = (variables as CreateTaskPayload).profiles ?? [];
      profileIds.forEach((pid) => {
        queryClient.invalidateQueries({
          queryKey: [PROFILE_TASKS_LIST_KEY, String(pid)],
        });
      });
      toast.success("Task created.");
    },
    onError: () => {
      toast.error("Failed to create task.");
    },
  });
}

/** PUT /profiles/:id/tasks/:taskId (v2 base URL) – update */
export function useUpdateProfileTask(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (data: {
      id: number;
      title: string;
      type?: string | null;
      priority?: string | null;
      description?: string | null;
      perform_at?: string | null;
      is_completed?: boolean | null;
      profile_ids?: number[];
      user_ids?: number[];
      [key: string]: unknown;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.put(`/profiles/${id}/tasks/${data.id}`, data, V2_CONFIG);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_TASKS_LIST_KEY, id] });
        queryClient.invalidateQueries({ queryKey: ["profile-task", id] });
      }
      toast.success("Task updated.");
    },
    onError: () => {
      toast.error("Failed to update task.");
    },
  });
}

/** PUT /accounts/:accountId/tasks/:taskId (v2 base URL) – update (account scoped) */
export function useUpdateAccountTask(accountId: number | null) {
  const queryClient = useQueryClient();
  const id = accountId == null ? null : String(accountId);
  return useMutation({
    mutationFn: async (data: UpdateTaskPayload) => {
      if (!id) throw new Error("Account id required");
      await apiClient.put(`/accounts/${id}/tasks/${data.id}`, data, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_TASKS_LIST_KEY] });
      toast.success("Task updated.");
    },
    onError: () => {
      toast.error("Failed to update task.");
    },
  });
}

/** DELETE /profiles/:id/tasks/mass-destroy (v2 base URL) – delete tasks (profile scoped, legacy) */
export function useDeleteProfileTasks(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.delete(`/profiles/${id}/tasks/mass-destroy`, {
        data: { ids },
        ...V2_CONFIG,
      });
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_TASKS_LIST_KEY, id] });
      }
      toast.success("Task(s) deleted.");
    },
    onError: () => {
      toast.error("Failed to delete task(s).");
    },
  });
}

/** DELETE /accounts/:accountId/tasks (v2 base URL) – delete tasks (account scoped) */
export function useDeleteAccountTasks(accountId: number | null) {
  const queryClient = useQueryClient();
  const id = accountId == null ? null : String(accountId);
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (!id) throw new Error("Account id required");
      await apiClient.delete(`/accounts/${id}/tasks`, {
        data: { ids },
        ...V2_CONFIG,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_TASKS_LIST_KEY] });
      toast.success("Task(s) deleted.");
    },
    onError: () => {
      toast.error("Failed to delete task(s).");
    },
  });
}

/** POST /accounts/:accountId/tasks/complete (v2 base URL) – mark tasks completed */
export function useCompleteAccountTasks(accountId: number | null) {
  const queryClient = useQueryClient();
  const id = accountId == null ? null : String(accountId);
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (!id) throw new Error("Account id required");
      await apiClient.post(`/accounts/${id}/tasks/complete`, { ids }, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_TASKS_LIST_KEY] });
      toast.success("Task(s) marked as completed.");
    },
    onError: () => {
      toast.error("Failed to complete task(s).");
    },
  });
}
