"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { db } from "@/lib/db";
import { buildCacheKey } from "@/hooks/api-hook";
import type { ReportListResponse, ReportPdfResponse } from "@/types/report";

const REPORT_LIST_KEY = "profile-report-list";

export function useProfileReportList(
  profileId: number | null,
  sort: string,
  sortType: "asc" | "desc",
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery<ReportListResponse>({
    queryKey: [REPORT_LIST_KEY, id, sort, sortType],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const url = `profile/${id}/report/list`;
      const params = { sort, sortType };
      const cacheKey = buildCacheKey([REPORT_LIST_KEY, id, sort, sortType]);
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      if (isOffline) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as ReportListResponse;
      }

      try {
        const res = await apiClient.get<ReportListResponse>(url, { params });
        try {
          await db.apiCache.put({
            key: cacheKey,
            url,
            data: res.data,
            cachedAt: new Date().toISOString(),
          });
        } catch {
          // ignore cache write errors
        }
        return res.data;
      } catch (error) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as ReportListResponse;
        throw error;
      }
    },
    enabled: id != null,
  });
}

export async function fetchReportPdf(
  profileId: number,
  metrics: string,
): Promise<string | null> {
  try {
    const res = await apiClient.get<ReportPdfResponse>(
      `profile/${profileId}/report/pdf`,
      { params: { metric: metrics } },
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}
