"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  fetchSalesForecasts,
  fetchSalesLeads,
  fetchSalesLeadsTotal,
  fetchSalesOpportunities,
  fetchSalesOpportunitiesTotal,
  fetchSalesSessions,
  fetchSalesSessionsTotal,
  patchSalesOpportunityPackageValue,
  patchSalesOpportunityPurchaseDate,
  patchSalesOpportunityStatus,
  patchSalesProfileNotes,
  patchSalesSessionGoal,
  patchSalesUserForecastGoal,
} from "@/lib/sales-api";
import { extractErrorMessage } from "@/hooks/api-hook";
import type {
  SalesForecastApiDataBlock,
  SalesForecastRow,
  SalesForecastListParams,
  SalesPipelineListParams,
  SalesTotalsMetric,
} from "@/types/sales";

export const SALES_QUERY_ROOT = "sales";

function forecastBlockToRows(data: SalesForecastApiDataBlock): SalesForecastRow[] {
  return Object.entries(data).map(([month, block]) => ({
    month,
    sessions_completed: block?.totals?.sessions_completed ?? null,
    leads_new: block?.totals?.leads_new ?? null,
    sales_new: block?.totals?.sales_new ?? null,
    sales_resign: block?.totals?.sales_resign ?? null,
    sales_total: block?.totals?.sales_total ?? null,
    leads_goal: block?.totals?.leads_goal ?? null,
    sales_goal_new: block?.totals?.sales_goal_new ?? null,
    sales_goal_resign: block?.totals?.sales_goal_resign ?? null,
    sessions_goal_completed: block?.totals?.sessions_goal_completed ?? null,
    sales_goal: block?.totals?.sales_goal ?? null,
    _forecast_items: block?.items ?? [],
  }));
}

function pipelineKey(
  segment: "leads" | "sessions" | "opportunities",
  p: SalesPipelineListParams,
) {
  return [
    SALES_QUERY_ROOT,
    segment,
    p.page,
    p.per_page,
    p.start_date,
    p.end_date,
    p.group.join(","),
    p.staff.join(","),
    p.search,
    p.sort_field,
    p.sort_direction,
    (p.profile_status ?? []).join(","),
  ] as const;
}

function forecastKey(p: SalesForecastListParams) {
  return [
    SALES_QUERY_ROOT,
    "forecasts",
    p.page,
    p.per_page,
    p.start_date,
    p.end_date,
    p.group.join(","),
    p.staff.join(","),
    p.sort_field,
    p.sort_direction,
    (p.profile ?? []).join(","),
  ] as const;
}

export function useSalesLeadsList(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: pipelineKey("leads", params),
    queryFn: () => fetchSalesLeads(params),
    enabled: options?.enabled ?? true,
  });
}

export function useSalesLeadsTotals(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...pipelineKey("leads", params), "totals"] as const,
    queryFn: async () => {
      const res = await fetchSalesLeadsTotal(params);
      return res.data ?? [];
    },
    enabled: options?.enabled ?? true,
  });
}

export function useSalesSessionsList(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: pipelineKey("sessions", params),
    queryFn: () => fetchSalesSessions(params),
    enabled: options?.enabled ?? true,
  });
}

export function useSalesSessionsTotals(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...pipelineKey("sessions", params), "totals"] as const,
    queryFn: async () => {
      const res = await fetchSalesSessionsTotal(params);
      return res.data ?? [];
    },
    enabled: options?.enabled ?? true,
  });
}

export function useSalesOpportunitiesList(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: pipelineKey("opportunities", params),
    queryFn: () => fetchSalesOpportunities(params),
    enabled: options?.enabled ?? true,
  });
}

export function useSalesOpportunitiesTotals(
  params: SalesPipelineListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...pipelineKey("opportunities", params), "totals"] as const,
    queryFn: async () => {
      const res = await fetchSalesOpportunitiesTotal(params);
      return res.data ?? [];
    },
    enabled: options?.enabled ?? true,
  });
}

export function useSalesForecasts(
  params: SalesForecastListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: forecastKey(params),
    queryFn: async () => {
      const body = await fetchSalesForecasts(params);
      const rows = forecastBlockToRows(body.data ?? {});
      return {
        rows,
        meta: body.meta,
        raw: body,
      };
    },
    enabled: options?.enabled ?? true,
  });
}

export function useInvalidateSalesQueries() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [SALES_QUERY_ROOT] });
}

export function useSalesPatchProfileNotes() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      profileId,
      body,
    }: {
      profileId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesProfileNotes(profileId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Note updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update note."),
  });
}

export function useSalesPatchSessionGoal() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      profileId,
      body,
    }: {
      profileId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesSessionGoal(profileId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Session goal updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update."),
  });
}

export function useSalesPatchOpportunityPackage() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      profileId,
      body,
    }: {
      profileId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesOpportunityPackageValue(profileId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Amount updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update."),
  });
}

export function useSalesPatchOpportunityPurchaseDate() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      profileId,
      body,
    }: {
      profileId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesOpportunityPurchaseDate(profileId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Purchase date updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update."),
  });
}

export function useSalesPatchOpportunityStatus() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      profileId,
      body,
    }: {
      profileId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesOpportunityStatus(profileId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Status updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update."),
  });
}

export function useSalesPatchForecastGoal() {
  const invalidate = useInvalidateSalesQueries();
  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: number;
      body: Record<string, unknown>;
    }) => {
      await patchSalesUserForecastGoal(userId, body);
    },
    onSuccess: () => {
      invalidate();
      toast.success("Forecast updated.");
    },
    onError: (e) => toast.error(extractErrorMessage(e) || "Failed to update."),
  });
}

export type { SalesPipelineListParams, SalesTotalsMetric };
