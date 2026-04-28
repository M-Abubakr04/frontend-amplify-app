"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type {
  AccountWorkoutsResponse,
  AddProgramsPayload,
  ProfileProgramsListParams,
  ProfileProgramsListResponse,
  ProgramsTreeResponse,
  ProfileProgramReferenceResponse,
  ProfileProgramCategoriesResponse,
  ProgramsListParams,
  ProgramsListResponse,
  AccountMetricsResponse,
  ProgramMetric,
  ProgramDetailResponse,
  ProgramDetail,
  CreateProgramPayload,
} from "@/types/programs";

const PROFILE_PROGRAMS_LIST_KEY = "profile-programs-list";

export function useProfileProgramsList(
  profileId: number | null,
  params: ProfileProgramsListParams = {},
) {
  const {
    page = 1,
    perPage = 10,
    search = "",
    sort = "created-at",
    sortBy = "desc",
    category = null,
  } = params;
  return useQuery({
    queryKey: [
      PROFILE_PROGRAMS_LIST_KEY,
      profileId,
      page,
      perPage,
      search,
      sort,
      sortBy,
      category,
    ],
    queryFn: async () => {
      if (!profileId) throw new Error("Profile id required");
      const requestParams: Record<string, unknown> = {
        page,
        perPage,
        search: search.trim(),
        sort,
        sortBy,
      };
      if (category) {
        requestParams.category = category;
      }
      const res = await apiClient.get<ProfileProgramsListResponse>(
        `/profile/${profileId}/programs/all`,
        { params: requestParams },
      );
      return res.data;
    },
    enabled: profileId != null,
  });
}

export function useProgramsTree(
  profileId: number | null,
  creatorIds: number[] = [],
  enabled = true,
) {
  return useQuery({
    queryKey: ["programs-tree", profileId, creatorIds],
    queryFn: async () => {
      if (!profileId) throw new Error("Profile id required");
      const params: Record<string, unknown> = {
        profile_id: profileId,
        page: 1,
        perPage: 500,
      };
      if (creatorIds.length > 0) params["creator_ids[]"] = creatorIds;
      const res = await apiClient.get<ProgramsTreeResponse>("/account/programs/tree", {
        params,
      });
      return res.data;
    },
    enabled: enabled && profileId != null,
  });
}

export function useAccountWorkouts(creatorIds: number[] = [], enabled = true) {
  return useQuery({
    queryKey: ["account-workouts", creatorIds],
    queryFn: async () => {
      const params: Record<string, unknown> = { page: 1, perPage: 100 };
      if (creatorIds.length > 0) params["creator_ids[]"] = creatorIds;
      const res = await apiClient.get<AccountWorkoutsResponse>("/account/workouts", {
        params,
      });
      return res.data;
    },
    enabled,
  });
}

/** GET /account/programs — flat list of programs for filter dropdowns */
export function useAccountProgramsList() {
  return useQuery({
    queryKey: ["account-programs-list"],
    queryFn: async () => {
      const res = await apiClient.get<{
        programs: { id: number; title: string }[];
      }>("/account/programs", { params: { page: 1, perPage: 500 } });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddPrograms(profileId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AddProgramsPayload) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.post(`/profile/${profileId}/programs`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Added to program successfully.");
    },
    onError: () => {
      toast.error("Failed to add to program.");
    },
  });
}

export function useUpdateProgramStatus(profileId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { workout_ids: number[]; is_completed: boolean }) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.post(`/profile/${profileId}/programs/status`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Status updated.");
    },
    onError: () => {
      toast.error("Failed to update status.");
    },
  });
}

export function useUpdateProgramDate(profileId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      programId: number;
      assigned_date: string | null;
    }) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.patch(
        `/profile/${profileId}/programs/${payload.programId}/partial`,
        {
          assigned_date: payload.assigned_date,
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Schedule date updated.");
    },
    onError: () => {
      toast.error("Failed to update schedule date.");
    },
  });
}

export function useDeletePrograms(profileId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.delete(`/profile/${profileId}/programs`, { data: { ids } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Workout(s) removed.");
    },
    onError: () => {
      toast.error("Failed to remove workout(s).");
    },
  });
}

export function useProfileProgramCategories(profileId: number | null) {
  return useQuery({
    queryKey: ["profile-program-categories", profileId],
    queryFn: async () => {
      if (!profileId) throw new Error("Profile id required");
      const res = await apiClient.get<ProfileProgramCategoriesResponse>(
        `/profile/${profileId}/programs/list`,
      );
      return res.data;
    },
    enabled: profileId != null,
  });
}

export function useProfileProgramReference(
  profileId: number | null,
  category: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["profile-program-reference", profileId, category],
    queryFn: async () => {
      if (!profileId) throw new Error("Profile id required");
      const res = await apiClient.get<ProfileProgramReferenceResponse>(
        `/profile/${profileId}/programs`,
        { params: { category } },
      );
      return res.data;
    },
    enabled: enabled && profileId != null && !!category,
  });
}

// ── Account programs library (paginated list page) ────────────────────────────

export const PROGRAMS_LIST_KEY = "programs-list";

export function useProgramsList(params: ProgramsListParams) {
  return useQuery({
    queryKey: [PROGRAMS_LIST_KEY, params],
    queryFn: async () => {
      const res = await apiClient.get<ProgramsListResponse>("/account/programs", {
        params: {
          search: params.search || undefined,
          page: params.page ?? 1,
          perPage: params.perPage ?? 10,
          sort: params.sort || undefined,
          sortBy: params.sortBy || undefined,
          ...(params.creator_ids?.length && { "creator_ids[]": params.creator_ids }),
        },
      });
      return res.data;
    },
  });
}

export function useDeleteAccountPrograms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await apiClient.delete("/account/programs", { data: { ids } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROGRAMS_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: ["account-programs-list"] });
      toast.success("Program(s) deleted successfully.");
    },
    onError: () => {
      toast.error("Failed to delete program(s).");
    },
  });
}

// ── Program form hooks ────────────────────────────────────────────────────────

export function useAccountMetrics() {
  return useQuery({
    queryKey: ["account-metrics"],
    queryFn: async () => {
      const res = await apiClient.get<AccountMetricsResponse>("/account-metrics");
      const raw = res.data.data ?? [];
      return raw
        .filter((m) => m.pseudonym !== "progress_photo")
        .map((m) => ({
          ...m,
          // API may return `id` rather than `metric_id` — normalise so both are set
          metric_id: m.metric_id ?? m.id ?? 0,
        })) as ProgramMetric[];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useProgramDetail(id: number | null) {
  return useQuery({
    queryKey: ["program-detail", id],
    queryFn: async () => {
      if (!id) throw new Error("Program id required");
      const res = await apiClient.get<ProgramDetailResponse>(`/account/programs/${id}`);
      return res.data.data as ProgramDetail;
    },
    enabled: id != null,
  });
}

export function useCreateProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateProgramPayload) => {
      const res = await apiClient.post<ProgramDetailResponse>(
        "/account/programs",
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROGRAMS_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: ["account-programs-list"] });
      toast.success("Program created successfully.");
    },
    onError: () => {
      toast.error("Failed to create program.");
    },
  });
}

export function useUpdateProgram(id: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateProgramPayload) => {
      if (!id) throw new Error("Program id required");
      const res = await apiClient.put<ProgramDetailResponse>(
        `/account/programs/${id}`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROGRAMS_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: ["account-programs-list"] });
      queryClient.invalidateQueries({ queryKey: ["program-detail", id] });
      toast.success("Program saved.");
    },
    onError: () => {
      toast.error("Failed to save program.");
    },
  });
}

export async function fetchProgramPdf(programId: number): Promise<string | null> {
  try {
    const res = await apiClient.get<{ data: { path: string } }>(
      `account/programs/${programId}/pdf`,
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}

export async function fetchProfileProgramPdf(
  profileId: number,
  programId: number,
): Promise<string | null> {
  try {
    const res = await apiClient.get<{ data: { path: string } }>(
      `profile/${profileId}/programs/${programId}/pdf`,
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}
