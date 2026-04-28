"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  AnalyticReportDetailResponse,
  AnalyticReportListResponse,
  AnalyticReportTypeDetailResponse,
  AnalyticReportTypesResponse,
  AnalyticRunReportOptions,
  AnalyticRunReportPayload,
  AnalyticRunReportResponse,
  AnalyticSaveReportPayload,
  AccountAnalyticMetricsResponse,
} from "@/types/analytics";
import { apiClient } from "@/lib/api-client";
import { useApiFetch, useApiMutation } from "./api-hook";

export const ANALYTICS_REPORTS_KEY = "analytics-reports";
export const ANALYTICS_REPORT_TYPES_KEY = "analytics-report-types";
export const ACCOUNT_ANALYTICS_METRICS_KEY = "account-analytics-metrics";

// ── List ──────────────────────────────────────────────────────────────────────

export interface AnalyticsReportsListParams {
  search?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  sortDir?: "asc" | "desc";
}

export function useAnalyticsReportsList(params: AnalyticsReportsListParams = {}) {
  const { search, page = 1, perPage = 10, sort, sortDir } = params;
  return useApiFetch<AnalyticReportListResponse>({
    key: [ANALYTICS_REPORTS_KEY],
    url: "/analytic/report/",
    params: {
      search: search || undefined,
      page,
      perPage,
      ...(sort ? { "sortBy[0][name]": sort, "sortBy[0][dir]": sortDir ?? "asc" } : {}),
    },
  });
}

// ── Report types ──────────────────────────────────────────────────────────────

export function useAnalyticsReportTypes() {
  return useApiFetch<AnalyticReportTypesResponse>({
    key: [ANALYTICS_REPORT_TYPES_KEY],
    url: "/analytic/report/types",
  });
}

export function useAnalyticsReportType(typeId: number | null) {
  return useApiFetch<AnalyticReportTypeDetailResponse>({
    key: [ANALYTICS_REPORT_TYPES_KEY, String(typeId)],
    url: `/analytic/report/types/${typeId}`,
    enabled: typeId != null && typeId > 0,
  });
}

// ── Single saved report ───────────────────────────────────────────────────────

export function useAnalyticsReport(reportId: number | null) {
  return useApiFetch<AnalyticReportDetailResponse>({
    key: [ANALYTICS_REPORTS_KEY, String(reportId)],
    url: `/analytic/report/${reportId}`,
    enabled: reportId != null && reportId > 0,
  });
}

// ── Account metrics (for metric_id dropdown) ──────────────────────────────────

export function useAccountAnalyticsMetrics() {
  return useApiFetch<AccountAnalyticMetricsResponse>({
    key: [ACCOUNT_ANALYTICS_METRICS_KEY],
    url: "/account-metrics",
    params: { type: "analytic" },
  });
}

// ── Run (POST /filter) — page/perPage go as query params ──────────────────────

export interface RunReportVariables {
  payload: AnalyticRunReportPayload;
  options?: AnalyticRunReportOptions;
}

export function useRunAnalyticsReport() {
  return useMutation<AnalyticRunReportResponse, Error, RunReportVariables>({
    mutationFn: async ({ payload, options }) => {
      const res = await apiClient.post<AnalyticRunReportResponse>(
        "/analytic/report/filter",
        payload,
        {
          params: {
            page: options?.page ?? 1,
            perPage: options?.perPage ?? 10,
          },
        },
      );
      console.log("🚀 ~ useRunAnalyticsReport ~ res:", res);
      return res.data;
    },
    onError: (error) => {
      const msg = (error as { response?: { data?: { message?: string } } })?.response
        ?.data?.message;
      toast.error(msg ?? "Failed to run report.");
    },
  });
}

// ── Export CSV ────────────────────────────────────────────────────────────────

export function useExportAnalyticsReport() {
  return useMutation<Blob, Error, AnalyticRunReportPayload>({
    mutationFn: async (payload) => {
      const res = await apiClient.post<Blob>(
        "/analytic/report/filter/export",
        payload,
        {
          responseType: "blob",
        },
      );
      return res.data;
    },
    onError: () => {
      toast.error("Failed to export report.");
    },
  });
}

// ── Export PDF ───────────────────────────────────────────────────────────────

export interface ExportPdfResponse {
  data: { id?: string; file?: string; path?: string };
}

export function useExportAnalyticsReportPdf() {
  return useMutation<ExportPdfResponse, Error, AnalyticRunReportPayload>({
    mutationFn: async (payload) => {
      const res = await apiClient.post<ExportPdfResponse>(
        "/analytic/report/filter/export-pdf",
        payload,
      );
      return res.data;
    },
    onError: () => {
      toast.error("Failed to generate PDF.");
    },
  });
}

// ── Download generated PDF ──────────────────────────────────────────────────

export async function downloadAnalyticsReportPdf(fileId: string): Promise<Blob> {
  const res = await apiClient.get<Blob>(`/analytic/report/download/${fileId}`, {
    responseType: "blob",
  });
  return res.data;
}

// ── Create ────────────────────────────────────────────────────────────────────

export function useCreateAnalyticsReport() {
  const queryClient = useQueryClient();
  return useApiMutation<AnalyticReportDetailResponse, AnalyticSaveReportPayload>(
    {
      url: "/analytic/report/",
      method: "POST",
      showSuccessToast: false,
      showErrorToast: true,
      invalidateKeys: [ANALYTICS_REPORTS_KEY],
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [ANALYTICS_REPORTS_KEY] });
      },
    },
  );
}

// ── Update ────────────────────────────────────────────────────────────────────

export interface UpdateAnalyticsReportVariables {
  id: number;
  payload: AnalyticSaveReportPayload;
}

export function useUpdateAnalyticsReport() {
  const queryClient = useQueryClient();
  return useApiMutation<AnalyticReportDetailResponse, UpdateAnalyticsReportVariables>(
    {
      url: "",
      method: "PUT",
      showSuccessToast: false,
      showErrorToast: true,
      mutationFn: async ({ id, payload }) => {
        const res = await apiClient.put<AnalyticReportDetailResponse>(
          `/analytic/report/${id}`,
          payload,
        );
        return res.data;
      },
    },
    {
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({ queryKey: [ANALYTICS_REPORTS_KEY] });
        queryClient.invalidateQueries({
          queryKey: [ANALYTICS_REPORTS_KEY, variables.id],
        });
      },
    },
  );
}

// ── Delete ────────────────────────────────────────────────────────────────────

export function useDeleteAnalyticsReport() {
  return useApiMutation<unknown, number>({
    url: "/analytic/report",
    method: "DELETE",
    showSuccessToast: false,
    showErrorToast: true,
    invalidateKeys: [ANALYTICS_REPORTS_KEY],
    mutationFn: async (id) => {
      const res = await apiClient.delete(`/analytic/report/${id}`);
      return res.data;
    },
  });
}

export function useDeleteAnalyticsReports() {
  return useApiMutation<unknown, number[]>({
    url: "/analytic/report-mass-destroy",
    method: "DELETE",
    showSuccessToast: false,
    showErrorToast: true,
    invalidateKeys: [ANALYTICS_REPORTS_KEY],
    mutationFn: async (ids) => {
      const res = await apiClient.delete("/analytic/report-mass-destroy", {
        data: { ids },
      });
      return res.data;
    },
  });
}
