"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type {
  AssessmentItem,
  AssessmentFormResponse,
  ProfileMetricItem,
} from "@/types/metrics";
import {
  PROFILE_METRICS_GRAPH_KEY,
  PROFILE_METRICS_RECENT_KEY,
  PROFILE_TESTING_LIST_KEY,
} from "@/hooks/use-metrics";

// ── Query keys ────────────────────────────────────────────────────────────────

export const PROFILE_ASSESSMENTS_KEY = "profile-assessments";
export const PROFILE_ASSESSMENT_FORM_KEY = "profile-assessment-form";
export const PROFILE_METRICS_ALL_KEY = "profile-metrics-all";

// ── GET /profile/:id/assessments ──────────────────────────────────────────────

export function useAssessments(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_ASSESSMENTS_KEY, id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data: AssessmentItem[] }>(
        `/profile/${id}/assessments`,
      );
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
    staleTime: 10 * 60 * 1000,
  });
}

// ── GET /profile/:id/testings/create?assessment= ─────────────────────────────

export function useAssessmentFormFields(
  profileId: number | string | null,
  assessment: string | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_ASSESSMENT_FORM_KEY, id, assessment],
    queryFn: async () => {
      if (!id || !assessment) throw new Error("Required params missing");
      const res = await apiClient.get<{ data: AssessmentFormResponse }>(
        `/profile/${id}/testings/create`,
        { params: { assessment } },
      );
      return res.data?.data ?? null;
    },
    enabled: Boolean(id && assessment && enabled),
    staleTime: 5 * 60 * 1000,
  });
}

// ── GET /profile/:id/metrics (for Update Metrics modal) ───────────────────────

export function useProfileMetrics(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_METRICS_ALL_KEY, id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data: ProfileMetricItem[] }>(
        `/profile/${id}/metrics`,
      );
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
  });
}

// ── POST /profile/:id/metrics/all (save Update Metrics modal) ─────────────────

export function useUpdateProfileMetrics(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>[]) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/metrics/all`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({
          queryKey: [PROFILE_ASSESSMENT_FORM_KEY, id],
        });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_ALL_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_TESTING_LIST_KEY, id] });
        queryClient.invalidateQueries({ queryKey: [PROFILE_METRICS_GRAPH_KEY, id] });
        queryClient.invalidateQueries({
          queryKey: [PROFILE_METRICS_RECENT_KEY, id],
        });
      }
      toast.success("Metrics updated.");
    },
    onError: () => {
      toast.error("Failed to update metrics.");
    },
  });
}

// ── POST /profile/:id/assessments (update assessment title) ───────────────────

export function useUpdateAssessmentTitle(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: Record<string, string>) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/assessments`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_ASSESSMENTS_KEY, id] });
      }
    },
    onError: () => {
      toast.error("Failed to update assessment title.");
    },
  });
}

// ── POST /profile/:id/testings (submit full assessment form) ──────────────────

export function useSubmitTestingForm(profileId: number | string | null) {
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
        queryClient.invalidateQueries({
          queryKey: [PROFILE_METRICS_RECENT_KEY, id],
        });
        queryClient.invalidateQueries({ queryKey: [PROFILE_TESTING_LIST_KEY, id] });
      }
      toast.success("Testing data saved.");
    },
    onError: () => {
      toast.error("Failed to save testing data.");
    },
  });
}
