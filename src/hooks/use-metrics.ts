"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type {
  ActiveMetricItem,
  GraphDataResponse,
  RecentMetricsResponse,
  TestingFormField,
  GoalFormField,
  ProtocolData,
  TestingListResponse,
} from "@/types/metrics";

// ── Query keys ────────────────────────────────────────────────────────────────

export const PROFILE_METRICS_GRAPH_KEY = "profile-metrics-graph";
export const PROFILE_METRICS_RECENT_KEY = "profile-metrics-recent";
export const PROFILE_METRICS_ACTIVE_KEY = "profile-metrics-active";
export const PROFILE_TESTING_LIST_KEY = "profile-testing-list";

// ── GET /profile/:id/active-metrics ──────────────────────────────────────────

export function useActiveMetrics(profileId: number | string | null, type?: string) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_METRICS_ACTIVE_KEY, id, type ?? ""],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data: ActiveMetricItem[] }>(
        `/profile/${id}/active-metrics`,
        { params: type ? { type } : undefined },
      );
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
    staleTime: 5 * 60 * 1000,
  });
}

// ── GET /profile/:id/graph-data ───────────────────────────────────────────────

export function useMetricGraphData(
  profileId: number | string | null,
  params: { startDate: string; endDate: string; metric: string } | null,
) {
  const id = profileId == null ? null : String(profileId);
  const enabled = id != null && id !== "" && params != null && !!params.metric;
  return useQuery({
    queryKey: [
      PROFILE_METRICS_GRAPH_KEY,
      id,
      params?.startDate,
      params?.endDate,
      params?.metric,
    ],
    queryFn: async () => {
      if (!id || !params) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: GraphDataResponse }>(
        `/profile/${id}/graph-data`,
        {
          params: {
            start_date: params.startDate,
            end_date: params.endDate,
            plot_type: params.metric,
          },
        },
      );
      return res.data?.data ?? null;
    },
    enabled,
  });
}

// ── GET /profile/:id/recent-metrics ──────────────────────────────────────────

export function useRecentMetrics(
  profileId: number | string | null,
  metric: string | null,
) {
  const id = profileId == null ? null : String(profileId);
  const enabled = id != null && id !== "" && !!metric;
  return useQuery({
    queryKey: [PROFILE_METRICS_RECENT_KEY, id, metric],
    queryFn: async () => {
      if (!id || !metric) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: RecentMetricsResponse }>(
        `/profile/${id}/recent-metrics`,
        { params: { metric } },
      );
      return res.data?.data ?? null;
    },
    enabled,
  });
}

// ── GET /profile/:id/testings/create?metric= ─────────────────────────────────

export function useTestingFormFields(
  profileId: number | string | null,
  metric: string | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["testing-form-fields", id, metric],
    queryFn: async () => {
      if (!id || !metric) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: TestingFormField[] }>(
        `/profile/${id}/testings/create`,
        { params: { metric } },
      );
      return res.data?.data ?? [];
    },
    enabled: Boolean(id && metric && enabled),
    staleTime: 10 * 60 * 1000,
  });
}

// ── GET /profile/:id/testings/show?id=&metric= ───────────────────────────────

export function useTestingDetail(
  profileId: number | string | null,
  testingId: number | null,
  metric: string | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["testing-detail", id, testingId, metric],
    queryFn: async () => {
      if (!id || testingId == null || !metric)
        throw new Error("Required params missing");
      const res = await apiClient.get<{
        data: { testing: TestingFormField[]; goal?: GoalFormField[] };
      }>(`/profile/${id}/testings/show`, { params: { id: testingId, metric } });
      return {
        testing: res.data?.data?.testing ?? [],
        goal: res.data?.data?.goal ?? [],
      };
    },
    enabled: Boolean(id && testingId != null && metric && enabled),
  });
}

// ── GET /profile/:id/goals/create?metric= ────────────────────────────────────

export function useGoalFormFields(
  profileId: number | string | null,
  metric: string | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["goal-form-fields", id, metric],
    queryFn: async () => {
      if (!id || !metric) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: GoalFormField[] }>(
        `/profile/${id}/goals/create`,
        { params: { metric } },
      );
      return res.data?.data ?? [];
    },
    enabled: Boolean(id && metric && enabled),
    staleTime: 10 * 60 * 1000,
  });
}

// ── GET /profile/protocol?metric= ────────────────────────────────────────────

export function useMetricProtocol(metric: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["metric-protocol", metric],
    queryFn: async () => {
      if (!metric) throw new Error("Metric required");
      const res = await apiClient.get<{ data: ProtocolData }>(`/profile/protocol`, {
        params: { metric },
      });
      return res.data?.data ?? null;
    },
    enabled: Boolean(metric && enabled),
    staleTime: 30 * 60 * 1000,
  });
}

// ── GET /profile/:id/testings (list) ─────────────────────────────────────────

export function useTestingList(
  profileId: number | string | null,
  params: {
    category: string;
    page: number;
    perPage: number;
    sort?: string;
    sortBy?: string;
  } | null,
) {
  const id = profileId == null ? null : String(profileId);
  const enabled = id != null && id !== "" && params != null && !!params.category;
  return useQuery({
    queryKey: [
      PROFILE_TESTING_LIST_KEY,
      id,
      params?.category,
      params?.page,
      params?.perPage,
      params?.sort,
      params?.sortBy,
    ],
    queryFn: async () => {
      if (!id || !params) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: TestingListResponse }>(
        `/profile/${id}/testings`,
        {
          params: {
            category: params.category,
            page: params.page,
            perPage: params.perPage,
            ...(params.sort && { sort: params.sort }),
            ...(params.sortBy && { sortBy: params.sortBy }),
          },
        },
      );
      return res.data?.data ?? null;
    },
    enabled,
  });
}

// ── POST /profile/:id/testings (add) ─────────────────────────────────────────

export function useAddTesting(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/testings`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_RECENT_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_TESTING_LIST_KEY, id] });
      }
      toast.success("Metric data added.");
    },
    onError: () => {
      toast.error("Failed to add metric data.");
    },
  });
}

// ── PUT /profile/:id/testings/:testingId (update) ────────────────────────────

export function useUpdateTesting(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async ({
      testingId,
      payload,
    }: {
      testingId: number;
      payload: Record<string, unknown>;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.put(`/profile/${id}/testings/${testingId}`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_RECENT_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_TESTING_LIST_KEY, id] });
      }
      toast.success("Metric data updated.");
    },
    onError: () => {
      toast.error("Failed to update metric data.");
    },
  });
}

// ── POST /profile/:id/testings/destroy (delete) ───────────────────────────────

export function useDeleteTestings(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async ({ ids, metric }: { ids: number[]; metric: string }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/testings/destroy`, { id: ids, metric });
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_RECENT_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_TESTING_LIST_KEY, id] });
      }
      toast.success("Data deleted.");
    },
    onError: () => {
      toast.error("Failed to delete data.");
    },
  });
}

// ── POST /profile/:id/goals/all (add goal) ───────────────────────────────────

export function useUpdateMetricGoal(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (
      payload: { name: string; goal_value: unknown; goal_date: string }[],
    ) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/goals/all`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_RECENT_KEY, id] });
      }
      toast.success("Goal saved.");
    },
    onError: () => {
      toast.error("Failed to save goal.");
    },
  });
}

// ── PUT /profile/:id/goals/:testingId (update goal) ───────────────────────────

export function useUpdateGoal(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async ({
      testingId,
      payload,
    }: {
      testingId: number;
      payload: Record<string, unknown>;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.put(`/profile/${id}/goals/${testingId}`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_RECENT_KEY, id] });
      }
      toast.success("Goal updated.");
    },
    onError: () => {
      toast.error("Failed to update goal.");
    },
  });
}
