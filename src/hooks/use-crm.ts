"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { toast } from "sonner";
import { extractErrorMessage } from "./api-hook";
import type {
  CrmListResponse,
  CrmSingleResponse,
  DeletionStrategyResponse,
  DeletionStrategyPayload,
  SyncSettingsResponse,
  SyncSettings,
  FieldMappingsResponse,
  FieldMappingsPayload,
  MappingsResponse,
  AddMappingPayload,
  ExternalsResponse,
  LogsResponse,
  LogSingleResponse,
  ActivityParams,
  CrmModule,
} from "@/types/crm";

const V2_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
};

export const CRM_LIST_KEY = "crm-list";
export const CRM_SINGLE_KEY = "crm-single";
export const CRM_DELETION_KEY = "crm-deletion-strategy";
export const CRM_SYNC_KEY = "crm-sync-settings";
export const CRM_FIELDS_KEY = "crm-field-mappings";
export const CRM_MAPPINGS_KEY = "crm-mappings";
export const CRM_ACTIVITY_KEY = "crm-activity-logs";

function pickFirstArray(...candidates: unknown[]): any[] {
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

// ─── CRM List ────────────────────────────────────────────────────────────────

export function useCrmList(accountId: number | null) {
  return useQuery({
    queryKey: [CRM_LIST_KEY, accountId],
    queryFn: async () => {
      if (!accountId) throw new Error("Account ID required");
      const res = await apiClient.get<CrmListResponse>(
        `/accounts/${accountId}/crm`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null,
  });
}

// ─── CRM Single ──────────────────────────────────────────────────────────────

export function useCrmSingle(accountId: number | null, crmId: number | null) {
  return useQuery({
    queryKey: [CRM_SINGLE_KEY, accountId, crmId],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const res = await apiClient.get<CrmSingleResponse>(
        `/accounts/${accountId}/crm/${crmId}`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

// ─── Deactivate CRM ─────────────────────────────────────────────────────────

export function useDeactivateCrm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ accountId, crmId }: { accountId: number; crmId: number }) => {
      const res = await apiClient.post(
        `/accounts/${accountId}/crm/${crmId}/deactivate`,
        {},
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CRM_LIST_KEY] });
      toast.success("GMS deactivated successfully.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to deactivate GMS.");
    },
  });
}

// ─── Deletion Strategy (Settings) ────────────────────────────────────────────

export function useDeletionStrategy(accountId: number | null, crmId: number | null) {
  return useQuery({
    queryKey: [CRM_DELETION_KEY, accountId, crmId],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const res = await apiClient.get<DeletionStrategyResponse>(
        `/accounts/${accountId}/crm/${crmId}/settings/deletion`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

export function useUpdateDeletionStrategy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      data,
    }: {
      accountId: number;
      crmId: number;
      data: DeletionStrategyPayload;
    }) => {
      const res = await apiClient.post<DeletionStrategyResponse>(
        `/accounts/${accountId}/crm/${crmId}/settings/deletion`,
        data,
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [CRM_DELETION_KEY, variables.accountId, variables.crmId],
      });
      toast.success("Settings updated.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to update settings.");
    },
  });
}

// ─── Sync Settings (per module) ──────────────────────────────────────────────

export function useSyncSettings(
  accountId: number | null,
  crmId: number | null,
  module: CrmModule,
) {
  return useQuery({
    queryKey: [CRM_SYNC_KEY, accountId, crmId, module],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const res = await apiClient.get<SyncSettingsResponse>(
        `/accounts/${accountId}/crm/${crmId}/settings/${module}/sync`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

export function useUpdateSyncSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      module,
      data,
    }: {
      accountId: number;
      crmId: number;
      module: CrmModule;
      data: SyncSettings;
    }) => {
      const res = await apiClient.post<SyncSettingsResponse>(
        `/accounts/${accountId}/crm/${crmId}/settings/${module}/sync`,
        data,
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [
          CRM_SYNC_KEY,
          variables.accountId,
          variables.crmId,
          variables.module,
        ],
      });
      toast.success("Sync settings updated.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to update sync settings.");
    },
  });
}

// ─── Field Mappings (per module) ─────────────────────────────────────────────

export function useFieldMappings(
  accountId: number | null,
  crmId: number | null,
  module: CrmModule,
) {
  return useQuery({
    queryKey: [CRM_FIELDS_KEY, accountId, crmId, module],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const res = await apiClient.get<FieldMappingsResponse>(
        `/accounts/${accountId}/crm/${crmId}/settings/${module}/fields`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

export function useUpdateFieldMappings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      module,
      data,
    }: {
      accountId: number;
      crmId: number;
      module: CrmModule;
      data: FieldMappingsPayload;
    }) => {
      const res = await apiClient.post(
        `/accounts/${accountId}/crm/${crmId}/settings/${module}/fields`,
        data,
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [
          CRM_FIELDS_KEY,
          variables.accountId,
          variables.crmId,
          variables.module,
        ],
      });
      toast.success("Field mappings saved.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to save field mappings.");
    },
  });
}

// ─── Mappings (per module) ───────────────────────────────────────────────────

export function useMappings(
  accountId: number | null,
  crmId: number | null,
  module: CrmModule,
  params: {
    page: number;
    limit: number;
    sortBy: string;
    sortDirection: string;
  },
) {
  return useQuery({
    queryKey: [CRM_MAPPINGS_KEY, accountId, crmId, module, params],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const res = await apiClient.get<MappingsResponse>(
        `/accounts/${accountId}/crm/${crmId}/mappings/${module}`,
        {
          params: {
            page: params.page,
            limit: params.limit,
            "sort[by]": params.sortBy,
            "sort[direction]": params.sortDirection,
          },
          ...V2_CONFIG,
        },
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

export function useAddMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      module,
      data,
    }: {
      accountId: number;
      crmId: number;
      module: CrmModule;
      data: AddMappingPayload;
    }) => {
      const res = await apiClient.post(
        `/accounts/${accountId}/crm/${crmId}/mappings/${module}`,
        data,
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CRM_MAPPINGS_KEY] });
      toast.success("Mapping added.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to add mapping.");
    },
  });
}

export function useDeleteMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      module,
      mappingId,
    }: {
      accountId: number;
      crmId: number;
      module: CrmModule;
      mappingId: number;
    }) => {
      const res = await apiClient.delete(
        `/accounts/${accountId}/crm/${crmId}/mappings/${module}/${mappingId}`,
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CRM_MAPPINGS_KEY] });
      toast.success("Mapping removed.");
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to remove mapping.");
    },
  });
}

export function useRefreshMappings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      accountId,
      crmId,
      module,
    }: {
      accountId: number;
      crmId: number;
      module: CrmModule;
    }) => {
      const res = await apiClient.post(
        `/accounts/${accountId}/crm/${crmId}/mappings/${module}/refresh`,
        {},
        V2_CONFIG,
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Sync has started.");
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: [CRM_MAPPINGS_KEY] });
        queryClient.invalidateQueries({ queryKey: [CRM_SINGLE_KEY] });
      }, 10000);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error) || "Failed to start sync.");
    },
  });
}

// ─── Externals (CRM-side entities for mapping) ──────────────────────────────

export async function fetchExternals(
  accountId: number,
  crmId: number,
  module: CrmModule,
  params: { page?: number; limit?: number; search?: string } = {},
): Promise<ExternalsResponse> {
  const res = await apiClient.get<ExternalsResponse>(
    `/accounts/${accountId}/crm/${crmId}/externals/${module}`,
    { params, ...V2_CONFIG },
  );
  return res.data;
}

export async function fetchExternalById(
  accountId: number,
  crmId: number | string,
  module: CrmModule,
  externalId: number | string,
): Promise<{ single?: Record<string, any> } & Record<string, any>> {
  const res = await apiClient.get(
    `/accounts/${accountId}/crm/${crmId}/externals/${module}/${externalId}`,
    V2_CONFIG,
  );
  const body = res.data as Record<string, any>;
  let single: Record<string, any> | undefined;
  if (body?.single && typeof body.single === "object" && !Array.isArray(body.single)) {
    single = body.single;
  } else if (
    body?.data?.single &&
    typeof body.data.single === "object" &&
    !Array.isArray(body.data.single)
  ) {
    single = body.data.single;
  } else if (
    body?.data?.data &&
    typeof body.data.data === "object" &&
    !Array.isArray(body.data.data)
  ) {
    single = body.data.data;
  } else if (body?.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    single = body.data;
  } else if (Array.isArray(body?.data?.list) && body.data.list[0]) {
    const row = body.data.list[0];
    if (row && typeof row === "object" && !Array.isArray(row)) single = row;
  } else if (Array.isArray(body?.list) && body.list[0]) {
    const row = body.list[0];
    if (row && typeof row === "object" && !Array.isArray(row)) single = row;
  } else if (Array.isArray(body?.records) && body.records[0]) {
    const row = body.records[0];
    if (row && typeof row === "object" && !Array.isArray(row)) single = row;
  } else if (
    body?.result &&
    typeof body.result === "object" &&
    !Array.isArray(body.result)
  ) {
    single = body.result;
  } else if (
    body?.record &&
    typeof body.record === "object" &&
    !Array.isArray(body.record)
  ) {
    single = body.record;
  }
  if (single) {
    return { ...body, single };
  }
  return body as { single?: Record<string, any> } & Record<string, any>;
}

export async function addCrmMapping(
  accountId: number,
  crmId: number | string,
  module: CrmModule,
  data: AddMappingPayload,
): Promise<Record<string, any>> {
  const res = await apiClient.post(
    `/accounts/${accountId}/crm/${crmId}/mappings/${module}`,
    data,
    V2_CONFIG,
  );
  return res.data as Record<string, any>;
}

/**
 * Account → CRM → Mappings “Create profiles from CRM”: minimal POST /profile (legacy parity).
 * Query flag skips full client-side validation when the backend supports it.
 */
export async function createProfileWithDisabledValidation(
  payload: Record<string, unknown>,
): Promise<Record<string, any>> {
  const res = await apiClient.post<Record<string, any>>("/profile", payload, {
    params: { disable_validation: 1 },
  });
  return res.data as Record<string, any>;
}

// ─── Activity Logs ───────────────────────────────────────────────────────────

export function useActivityLogs(
  accountId: number | null,
  crmId: number | null,
  params: ActivityParams,
) {
  return useQuery({
    queryKey: [CRM_ACTIVITY_KEY, accountId, crmId, params],
    queryFn: async () => {
      if (!accountId || !crmId) throw new Error("Account/GMS ID required");
      const queryParams: Record<string, unknown> = {
        page: params.page,
        limit: params.limit,
      };
      if (params.search?.trim()) queryParams.search = params.search.trim();
      if (params.type) queryParams.type = params.type;
      if (params.date_from) queryParams.date_from = params.date_from;
      if (params.date_to) queryParams.date_to = params.date_to;

      const res = await apiClient.get<LogsResponse>(
        `/accounts/${accountId}/crm/${crmId}/logs`,
        { params: queryParams, ...V2_CONFIG },
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null,
  });
}

export function useLogSingle(
  accountId: number | null,
  crmId: number | null,
  logId: number | null,
) {
  return useQuery({
    queryKey: ["crm-log-single", accountId, crmId, logId],
    queryFn: async () => {
      if (!accountId || !crmId || !logId) throw new Error("IDs required");
      const res = await apiClient.get<LogSingleResponse>(
        `/accounts/${accountId}/crm/${crmId}/logs/${logId}`,
        V2_CONFIG,
      );
      return res.data;
    },
    enabled: accountId != null && crmId != null && logId != null,
  });
}

// ─── TM entity search (for Add Mapping modals) ──────────────────────────────

export async function searchTmGroups(
  search: string,
): Promise<{ id: number; name: string }[]> {
  const params: Record<string, unknown> = { without_mapped: 1 };
  if (search) params.search = search;
  const res = await apiClient.get<any>("/groups", { params });
  const raw = res.data;
  return pickFirstArray(
    raw?.data?.data,
    raw?.data?.list,
    raw?.data?.groups,
    raw?.data,
    raw?.list,
    raw?.groups,
    raw,
  );
}

export async function searchTmUsers(
  search: string,
): Promise<
  { id: number; first_name?: string; last_name?: string; fullName?: string }[]
> {
  const params: Record<string, unknown> = { without_mapped: 1 };
  if (search) params.search = search;
  const res = await apiClient.get<any>("/users", { params });
  const raw = res.data;
  return pickFirstArray(
    raw?.data?.data,
    raw?.data?.list,
    raw?.data?.users,
    raw?.data,
    raw?.list,
    raw?.users,
    raw,
  );
}

export async function searchTmProfiles(
  search: string,
): Promise<{ profile_id: number; first_name?: string; last_name?: string }[]> {
  const params: Record<string, unknown> = { without_mapped: 1 };
  if (search) params.search = search;
  const res = await apiClient.get<any>("/profiles/all", { params });
  const raw = res.data;
  return pickFirstArray(
    raw?.data?.data,
    raw?.data?.list,
    raw?.data?.profiles,
    raw?.data,
    raw?.list,
    raw?.profiles,
    raw,
  );
}

export async function searchTmEvents(
  accountId: number,
): Promise<{ id: number; title?: string; name?: string }[]> {
  const res = await apiClient.get<any>(`/accounts/${accountId}/events/tiny`, {
    params: { date_from: "2022-01-01" },
    ...V2_CONFIG,
  });
  const raw = res.data;
  return pickFirstArray(raw?.list, raw?.data?.list, raw?.data, raw);
}
