/**
 * Sales v2 HTTP helpers — paths and payloads aligned with legacy
 * `public/web-app/src/app/crud/{leads,opportunities,session,forecast}.crud.js`.
 */
import { apiClient } from "@/lib/api-client";
import type {
  SalesForecastApiResponse,
  SalesListApiResponse,
  SalesPipelineListParams,
  SalesForecastListParams,
  SalesTotalsApiResponse,
} from "@/types/sales";

const V2_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
};

function buildPipelineQueryParams(
  p: SalesPipelineListParams,
  options: { includeProfileStatus: boolean },
): Record<string, unknown> {
  const q: Record<string, unknown> = {
    page: p.page,
    per_page: p.per_page,
    start_date: p.start_date,
    end_date: p.end_date,
  };
  if (p.search.trim()) q.search = p.search.trim();
  if (p.sort_field) {
    q.sort_field = p.sort_field;
    const dir = String(p.sort_direction || "asc").toLowerCase();
    q.sort_direction = dir === "desc" ? "desc" : "asc";
  }
  if (p.group.length) q["group[]"] = p.group;
  if (p.staff.length) q["staff[]"] = p.staff;
  if (options.includeProfileStatus && p.profile_status?.length) {
    q["profile_status[]"] = p.profile_status;
  }
  return q;
}

export async function fetchSalesLeads(
  params: SalesPipelineListParams,
): Promise<SalesListApiResponse> {
  const res = await apiClient.get<SalesListApiResponse>("/sales/leads", {
    params: buildPipelineQueryParams(params, { includeProfileStatus: true }),
    ...V2_CONFIG,
  });
  return res.data;
}

export async function fetchSalesLeadsTotal(
  params: SalesPipelineListParams,
): Promise<SalesTotalsApiResponse> {
  const res = await apiClient.get<SalesTotalsApiResponse>("/sales/leads/total", {
    params: buildPipelineQueryParams(params, { includeProfileStatus: true }),
    ...V2_CONFIG,
  });
  return res.data;
}

export async function fetchSalesSessions(
  params: SalesPipelineListParams,
): Promise<SalesListApiResponse> {
  const res = await apiClient.get<SalesListApiResponse>("/sales/sessions", {
    params: buildPipelineQueryParams(params, { includeProfileStatus: true }),
    ...V2_CONFIG,
  });
  return res.data;
}

export async function fetchSalesSessionsTotal(
  params: SalesPipelineListParams,
): Promise<SalesTotalsApiResponse> {
  const res = await apiClient.get<SalesTotalsApiResponse>("/sales/sessions/total", {
    params: buildPipelineQueryParams(params, { includeProfileStatus: true }),
    ...V2_CONFIG,
  });
  return res.data;
}

export async function fetchSalesOpportunities(
  params: SalesPipelineListParams,
): Promise<SalesListApiResponse> {
  const res = await apiClient.get<SalesListApiResponse>("/sales/opportunities", {
    params: buildPipelineQueryParams(params, { includeProfileStatus: false }),
    ...V2_CONFIG,
  });
  return res.data;
}

export async function fetchSalesOpportunitiesTotal(
  params: SalesPipelineListParams,
): Promise<SalesTotalsApiResponse> {
  const res = await apiClient.get<SalesTotalsApiResponse>(
    "/sales/opportunities/total",
    {
      params: buildPipelineQueryParams(params, { includeProfileStatus: false }),
      ...V2_CONFIG,
    },
  );
  return res.data;
}

/**
 * Forecast “staff details” nested table (legacy web-app) loads the same rows as
 * the Opportunities pipeline: `GET /sales/opportunities` with `staff[]` = selected
 * user and date bounds = that forecast month (YYYY-MM-DD).
 */
export async function fetchSalesForecasts(
  params: SalesForecastListParams,
): Promise<SalesForecastApiResponse> {
  const q: Record<string, unknown> = {
    page: params.page,
    per_page: params.per_page,
    start_date: params.start_date,
    end_date: params.end_date,
  };
  if (params.sort_field) {
    q.sort_field = params.sort_field;
    const dir = String(params.sort_direction || "asc").toLowerCase();
    q.sort_direction = dir === "desc" ? "desc" : "asc";
  }
  if (params.group.length) q["group[]"] = params.group;
  if (params.staff.length) q["staff[]"] = params.staff;
  if (params.profile?.length) q["profile[]"] = params.profile;

  const res = await apiClient.get<SalesForecastApiResponse>("/sales/forecasts", {
    params: q,
    ...V2_CONFIG,
  });
  return res.data;
}

/** PATCH /sales/profiles/:profileId/notes — leads & opportunities & sessions notes. */
export async function patchSalesProfileNotes(
  profileId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/profiles/${profileId}/notes`,
    body,
    V2_CONFIG,
  );
  return res.data;
}

/** PATCH /sales/sessions/profiles/:profileId/goal */
export async function patchSalesSessionGoal(
  profileId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/sessions/profiles/${profileId}/goal`,
    body,
    V2_CONFIG,
  );
  return res.data;
}

/** PATCH /sales/profiles/:profileId/package-value */
export async function patchSalesOpportunityPackageValue(
  profileId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/profiles/${profileId}/package-value`,
    body,
    V2_CONFIG,
  );
  return res.data;
}

/** PATCH /sales/profiles/:profileId/purchase-date */
export async function patchSalesOpportunityPurchaseDate(
  profileId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/profiles/${profileId}/purchase-date`,
    body,
    V2_CONFIG,
  );
  return res.data;
}

/** PATCH /sales/profiles/:profileId/opportunity-status */
export async function patchSalesOpportunityStatus(
  profileId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/profiles/${profileId}/opportunity-status`,
    body,
    V2_CONFIG,
  );
  return res.data;
}

/** PATCH /sales/users/:userId/forecast-goal */
export async function patchSalesUserForecastGoal(
  userId: number,
  body: Record<string, unknown>,
): Promise<unknown> {
  const res = await apiClient.patch(
    `/sales/users/${userId}/forecast-goal`,
    body,
    V2_CONFIG,
  );
  return res.data;
}
