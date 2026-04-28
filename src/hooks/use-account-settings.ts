"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation, useApiFetch } from "./api-hook";
import { useAccountId } from "./use-account";
import type {
  UpdateUserInfoPayload,
  UpdateAccountPayload,
  PrivilegesResponse,
  PrivilegePayload,
  AccountMetricsResponse,
  UpdateMetricPayload,
  AccountAssessmentsResponse,
  AccountAssessment,
  AccountInterpretationsResponse,
  UpdateInterpretationPayload,
  IntegrationsResponse,
  IntegrationValuesMap,
} from "@/types/account";
import { apiClient } from "@/lib/api-client";

export type {
  UpdateUserInfoPayload,
  UpdateAccountPayload,
  PrivilegePayload,
  UpdateMetricPayload,
  UpdateInterpretationPayload,
  IntegrationValuesMap,
} from "@/types/account";

/** POST /api/user-info – update current user's profile */
export function useUpdateUserInfo() {
  return useApiMutation<{ message?: string; success?: boolean }, UpdateUserInfoPayload>(
    {
      url: "/user-info",
      method: "POST",
      invalidateKeys: ["user"],
      showSuccessToast: false,
    },
  );
}

/** POST /api/account – update account info */
export function useUpdateAccount() {
  return useApiMutation<
    { message?: string; success?: boolean; data?: unknown },
    UpdateAccountPayload
  >({
    url: "/account",
    method: "POST",
    invalidateKeys: ["account"],
    showSuccessToast: false,
  });
}

// ─── User Privileges ─────────────────────────────────────────────────────────

/** GET /api/privileges */
export function usePrivileges(enabled = true) {
  return useApiFetch<PrivilegesResponse>(
    { key: ["privileges"], url: "/privileges", enabled },
    { retry: false },
  );
}

/** POST /api/add-privilege */
export function useAddPrivilege() {
  return useApiMutation<{ message?: string }, PrivilegePayload>({
    url: "/add-privilege",
    method: "POST",
    invalidateKeys: ["privileges"],
    showSuccessToast: false,
  });
}

/** POST /api/remove-privilege */
export function useRemovePrivilege() {
  return useApiMutation<{ message?: string }, PrivilegePayload>({
    url: "/remove-privilege",
    method: "POST",
    invalidateKeys: ["privileges"],
    showSuccessToast: false,
  });
}

// ─── Account Metrics ─────────────────────────────────────────────────────────

/** GET /api/account-metrics */
export function useAccountMetrics(enabled = true) {
  return useApiFetch<AccountMetricsResponse>({
    key: ["account-metrics"],
    url: "/account-metrics",
    enabled,
  });
}

/** POST /api/account-metrics */
export function useUpdateMetric() {
  return useApiMutation<{ message?: string }, UpdateMetricPayload>({
    url: "/account-metrics",
    method: "POST",
    invalidateKeys: ["account-metrics"],
    showSuccessToast: false,
  });
}

/** POST /api/account/:id/measurement-system */
export function useChangeMeasurementSystem() {
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  return useApiMutation<{ message?: string }, { measurement_system: string }>({
    url: accountId
      ? `/account/${accountId}/measurement-system`
      : "/account/measurement-system",
    method: "POST",
    showSuccessToast: false,
    mutationFn: async (variables) => {
      const id = accountId;
      if (!id) throw new Error("Account ID not available");
      const res = await apiClient.post<{ message?: string }>(
        `/account/${id}/measurement-system`,
        variables,
      );
      queryClient.invalidateQueries({ queryKey: ["account"] });
      return res.data;
    },
  });
}

// ─── Account Assessments (Testing column headers) ─────────────────────────────

/** GET /api/account-assessment */
export function useAccountAssessments(enabled = true) {
  return useApiFetch<AccountAssessmentsResponse>({
    key: ["account-assessments"],
    url: "/account-assessment",
    enabled,
  });
}

/** POST /api/account-assessment */
export function useUpdateAccountAssessment() {
  return useApiMutation<{ message?: string }, Partial<AccountAssessment>>({
    url: "/account-assessment",
    method: "POST",
    invalidateKeys: ["account-assessments"],
    showSuccessToast: false,
  });
}

// ─── Results Interpretation ───────────────────────────────────────────────────

/** GET /api/account-interpretations */
export function useAccountInterpretations(enabled = true) {
  return useApiFetch<AccountInterpretationsResponse>({
    key: ["account-interpretations"],
    url: "/account-interpretations",
    enabled,
  });
}

/** POST /api/account-interpretations */
export function useUpdateInterpretation() {
  return useApiMutation<{ message?: string }, UpdateInterpretationPayload>({
    url: "/account-interpretations",
    method: "POST",
    invalidateKeys: ["account-interpretations"],
    showSuccessToast: false,
  });
}

// ─── Integrations ─────────────────────────────────────────────────────────────

/** GET /api/account-integrations */
export function useAccountIntegrations(enabled = true) {
  return useApiFetch<IntegrationsResponse>({
    key: ["account-integrations"],
    url: "/account-integrations",
    enabled,
  });
}

/** POST /api/account-integrations */
export function useUpdateIntegration() {
  return useApiMutation<{ message?: string }, IntegrationValuesMap>({
    url: "/account-integrations",
    method: "POST",
    invalidateKeys: ["account-integrations"],
    showSuccessToast: false,
  });
}

// ─── File Upload (for logo) ───────────────────────────────────────────────────

/** POST /api/upload-file — multipart form upload, returns { id, path, ... } */
export async function uploadFile(
  file: File,
): Promise<{ id: number; path: string; thumbnail_path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post<{
    data: { id: number; path: string; thumbnail_path: string };
  }>("/upload-file", formData, { headers: { "Content-Type": "multipart/form-data" } });
  return res.data.data;
}
