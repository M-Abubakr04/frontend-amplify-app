"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  AccountFormResponse,
  AccountFormsListResponse,
  CreateProfilePayload,
  ParQResponse,
  ParqSignatureFile,
  ParqUploadedFileResponse,
  ProfileStatusErrorResponse,
  ProfilesListParams,
  ProfilesListResponse,
  ProgramsTreeResponse,
} from "@/types/profiles";
import { apiClient } from "@/lib/api-client";
import { db } from "@/lib/db";
import { buildCacheKey, useApiFetch } from "./api-hook";

const PROFILES_LIST_KEY = ["profiles-list"];
const PAR_Q_KEY = ["par-questions"];

export type {
  ProfileStatusTab,
  ProfileStaff,
  ProfileGroup,
  ProfileListItem,
  ProfilesListData,
  ProfilesListResponse,
  ProfilesListParams,
} from "@/types/profiles";

/** GET /par-questions – cached and served from cache when offline */
export function useParQ() {
  return useApiFetch<ParQResponse>({
    key: PAR_Q_KEY,
    url: "/par-questions",
    params: {},
    enabled: true,
  });
}

function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

export function useCreateProfile() {
  const queryClient = useQueryClient();
  return useMutation<{ data: { id: number } }, Error, CreateProfilePayload>({
    mutationFn: async (payload) => {
      if (!isOnline()) {
        await apiClient.enqueueMutation({
          entityType: "profiles",
          operation: "create",
          payload: { ...payload },
          endpoint: "/profile",
        });
        toast.info("You are offline. Changes will be synced when you reconnect.");
        return { data: { id: -1 } };
      }
      const res = await apiClient.post<{ data: { id: number } }>("/profile", payload);
      return res.data;
    },
    onSuccess: () => {
      if (isOnline()) {
        queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
      }
    },
    onError: (err: Error) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to create profile.";
      toast.error(msg);
    },
  });
}

export function useUploadProfilePhoto() {
  return useMutation<ParqSignatureFile, Error, File>({
    mutationFn: async (file) => {
      if (!isOnline()) {
        const { db } = await import("@/lib/db");
        const localId = await db.offlineFiles.add({
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          blob: file,
          createdAt: new Date().toISOString(),
        });
        return { id: -Number(localId) } as ParqSignatureFile;
      }
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiClient.post<ParqUploadedFileResponse>(
        "/upload-file",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      return res.data.data;
    },
  });
}

export function useSetProfilePhoto() {
  return useMutation<unknown, Error, { profileId: number; fileId: number }>({
    mutationFn: async ({ profileId, fileId }) => {
      await apiClient.post(`/profile/${profileId}/avatar`, { file_id: fileId });
    },
  });
}

/** GET /account/forms?perPage=100 – fetch all account forms */
export function useAccountFormsList() {
  return useQuery<AccountFormsListResponse, Error>({
    queryKey: ["account-forms-list"],
    queryFn: async () => {
      const res = await apiClient.get<AccountFormsListResponse>("/account/forms", {
        params: { perPage: 100 },
      });
      return res.data;
    },
  });
}

/** GET /account/forms/{id} – fetch account form detail */
export function useAccountForm(formId: number | null) {
  return useQuery<AccountFormResponse | null, Error>({
    queryKey: ["account-form", formId],
    queryFn: async () => {
      if (!formId) return null;
      const res = await apiClient.get<AccountFormResponse>(`/account/forms/${formId}`);
      return res.data;
    },
    enabled: !!formId,
  });
}

/** POST /profile/{id}/forms – store form answers */
export function useStoreForm() {
  return useMutation<
    unknown,
    Error,
    {
      profileId: number;
      formId: number;
      answers: Array<{ input_id: number; value: string | number | null }>;
    }
  >({
    mutationFn: async ({ profileId, formId, answers }) => {
      await apiClient.post(`/profile/${profileId}/forms`, {
        form_id: formId,
        answers,
      });
    },
  });
}

/** Status IDs for POST /profile/{profile_id}/status */
export const PROFILE_STATUS_ID = {
  primary: 1,
  active: 2,
  archived: 3,
  deleted: 4,
  template: 5,
} as const;

function getProfileStatusErrorMessage(err: Error): string {
  const data = (err as ProfileStatusErrorResponse)?.response?.data;
  if (!data) return "Failed to update profile status.";
  const error = data.error;
  if (Array.isArray(error) && error.length > 0) return error.join(" ");
  if (typeof error === "string") return error;
  if (data.message) return data.message;
  return "Failed to update profile status.";
}

/** POST /profile/{profile_id}/status – update profile status */
export function useUpdateProfileStatus() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { profileId: number; statusId: number }>({
    mutationFn: async ({ profileId, statusId }) => {
      await apiClient.post(`/profile/${profileId}/status`, { status_id: statusId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
    },
    onError: (err: Error) => {
      toast.error(getProfileStatusErrorMessage(err));
    },
  });
}

/** POST /profile/status – bulk update profile status (status_id, profiles[]) */
export function useBulkUpdateProfileStatus() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { statusId: number; profileIds: number[] }>({
    mutationFn: async ({ statusId, profileIds }) => {
      await apiClient.post("/profile/status", {
        status_id: statusId,
        profiles: profileIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
    },
    onError: (err: Error) => {
      toast.error(getProfileStatusErrorMessage(err));
    },
  });
}

/** GET /account/programs/tree – programs for assign-program modal */
export function useProgramsTree(
  params: { search?: string; page?: number; perPage?: number } = {},
) {
  const { search = "", page = 1, perPage = 500 } = params;
  return useQuery<ProgramsTreeResponse, Error>({
    queryKey: ["programs-tree", search, page, perPage],
    queryFn: async () => {
      const res = await apiClient.get<ProgramsTreeResponse>("/account/programs/tree", {
        params: { search, page, perPage },
      });
      return res.data;
    },
  });
}

/** POST /profiles/assign-program – assign selected profiles to a program */
export function useAssignProgram() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { programId: number; profileIds: number[] }>({
    mutationFn: async ({ programId, profileIds }) => {
      await apiClient.post("/profiles/assign-program", {
        programId,
        profileIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
    },
    onError: (err: Error) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to assign program.";
      toast.error(msg);
    },
  });
}

/**
 * POST /profile/attach — attach staff and/or groups to profiles (legacy app contract).
 * Staff-only: { profiles, staffs, groups: [] }
 * Groups-only: { profiles, staffs: [], groups }
 */
export function useBulkAssignStaff() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { staffUserIds: number[]; profileIds: number[] }>({
    mutationFn: async ({ staffUserIds, profileIds }) => {
      await apiClient.post("/profile/attach", {
        profiles: [...new Set(profileIds)],
        staffs: [...new Set(staffUserIds)],
        groups: [],
      });
    },
    onSuccess: (_, { profileIds }) => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
      toast.success(
        profileIds.length === 1
          ? "Staff attached to 1 profile."
          : `Staff attached to ${profileIds.length} profiles.`,
      );
    },
    onError: (err: Error) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to attach staff.";
      toast.error(msg);
    },
  });
}

export function useBulkAssignGroup() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { groupIds: number[]; profileIds: number[] }>({
    mutationFn: async ({ groupIds, profileIds }) => {
      await apiClient.post("/profile/attach", {
        profiles: [...new Set(profileIds)],
        staffs: [],
        groups: [...new Set(groupIds)],
      });
    },
    onSuccess: (_, { profileIds }) => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
      toast.success(
        profileIds.length === 1
          ? "Groups attached to 1 profile."
          : `Groups attached to ${profileIds.length} profiles.`,
      );
    },
    onError: (err: Error) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to attach groups.";
      toast.error(msg);
    },
  });
}

/** POST /account/forms/:formId/notifications – send form to selected profiles */
export function useSendFormNotification() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { formId: number; profile_ids: number[] }>({
    mutationFn: async ({ formId, profile_ids }) => {
      await apiClient.post(`/account/forms/${formId}/notifications`, {
        profile_ids,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_LIST_KEY });
    },
    onError: (err: Error) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to send form.";
      toast.error(msg);
    },
  });
}

export function useProfilesList(params: ProfilesListParams) {
  const {
    page,
    perPage,
    tab,
    search,
    sort = "name",
    sortBy = "asc",
    filter,
    status: statusParam,
    without_staff: withoutStaffParam,
    group,
    staff,
  } = params;

  // When using dynamic tabs, status/without_staff are passed explicitly; otherwise derive from tab.
  const status =
    statusParam !== undefined && statusParam !== null
      ? statusParam
      : tab === "active" || tab === "unassigned"
        ? 2
        : tab === "archived"
          ? 3
          : tab === "template"
            ? 5
            : null;

  const without_staff =
    withoutStaffParam !== undefined && withoutStaffParam !== null
      ? withoutStaffParam
      : tab === "unassigned"
        ? 1
        : null;

  const apiParams = {
    page,
    per_page: perPage,
    status: status ?? undefined,
    search: search && search.trim().length > 0 ? search.trim() : undefined,
    without_staff: without_staff ?? undefined,
    sort,
    sortBy,
    group: group ?? undefined,
    staff: staff ?? undefined,
    ...(filter ? { [filter]: 1 } : {}),
  };

  const key = [
    "profiles-list",
    String(tab),
    String(status ?? ""),
    String(without_staff ?? ""),
    String(group ?? ""),
    String(staff ?? ""),
    search ?? "",
    sort,
    sortBy,
    filter ?? "",
  ];
  const queryKey = [...key, apiParams];

  const emptyListResponse: ProfilesListResponse = {
    data: {
      current_page: page,
      per_page: perPage,
      total: 0,
      last_page: 1,
      profiles: [],
    },
  };

  return useQuery<ProfilesListResponse, Error>({
    queryKey,
    queryFn: async () => {
      const cacheKey = buildCacheKey(queryKey);
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      if (isOffline) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as ProfilesListResponse;
        return emptyListResponse;
      }

      try {
        const res = await apiClient.get<ProfilesListResponse>("/profiles", {
          params: apiParams,
        });
        try {
          await db.apiCache.put({
            key: cacheKey,
            url: "/profiles",
            data: res.data,
            cachedAt: new Date().toISOString(),
          });
        } catch {
          /* ignore */
        }
        return res.data;
      } catch {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as ProfilesListResponse;
        return emptyListResponse;
      }
    },
    enabled: true,
  });
}
