"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  ActiveMetricItem,
  CircumferenceItem,
  CreateProfilePayload,
  HighPriorityMetricItem,
  ParqSignatureFile,
  ProfileDetailResponse,
  ProfileExerciseItem,
  ProfileFormDetailInput,
  ProfileFormDetailResponse,
  ProfileFormListItem,
  ProfileMetricItem,
  ProfileMetricUpdatePayload,
  ProfileNotesListResponse,
  ProfileScoreBoardResponse,
  ProfileGoalsResponse,
  RecentMetricPoint,
  SaveProfileGoalPayload,
} from "@/types/profiles";
import { apiClient } from "@/lib/api-client";
import { db } from "@/lib/db";
import { buildCacheKey } from "./api-hook";

const PROFILE_DETAIL_KEY = "profile-detail";
const PROFILE_SCORE_BOARD_KEY = "profile-score-board";

/** GET /profile/:id – single profile detail */
export function useProfileDetail(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_DETAIL_KEY, id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const url = `/profile/${id}`;
      const cacheKey = buildCacheKey([PROFILE_DETAIL_KEY, id]);
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      if (isOffline) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return (cached.data as ProfileDetailResponse).data;
      }

      const res = await apiClient.get<ProfileDetailResponse>(url);
      try {
        await db.apiCache.put({
          key: cacheKey,
          url,
          data: res.data,
          cachedAt: new Date().toISOString(),
        });
      } catch {
        // ignore
      }
      return res.data.data;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/score-board – profile score board */
export function useProfileScoreBoard(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: [PROFILE_SCORE_BOARD_KEY, id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const url = `/profile/${id}/score-board`;
      const cacheKey = buildCacheKey([PROFILE_SCORE_BOARD_KEY, id]);
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      if (isOffline) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data ?? null;
      }

      const res = await apiClient.get<ProfileScoreBoardResponse>(url);
      // API returns the array directly (not wrapped in {data: [...]})
      const items = Array.isArray(res.data) ? res.data : (res.data?.data ?? null);
      try {
        await db.apiCache.put({
          key: cacheKey,
          url,
          data: items,
          cachedAt: new Date().toISOString(),
        });
      } catch {
        // ignore
      }
      return items;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/gallery – progress/images (params: is_progress, perPage, page, media_type) */
export function useProfileGallery(
  profileId: number | string | null,
  options?: { isProgress?: boolean },
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-gallery", id, options?.isProgress],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const params: Record<string, string | number> = {
        perPage: 100,
        page: 1,
        media_type: "images",
      };
      if (options?.isProgress !== undefined) {
        params.is_progress = options.isProgress ? 1 : 0;
      }
      const res = await apiClient.get<{
        data?: unknown[] | { data?: unknown[] };
      }>(`/profile/${id}/gallery`, { params });
      const raw = res.data?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === "object" && "data" in raw)
        return (raw as { data?: unknown[] }).data ?? [];
      return [];
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/checklist */
export function useProfileChecklist(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-checklist", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data?: unknown[] }>(`/profile/${id}/checklist`);
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/high-priority-metrics */
export function useHighPriorityMetrics(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-high-priority-metrics", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data?: HighPriorityMetricItem[] }>(
        `/profile/${id}/high-priority-metrics`,
      );
      const list = res.data?.data ?? [];
      return list
        .filter((item) => !!item.date)
        .map((item) => ({ ...item, days: parseInt(String(item.days), 10) || 0 }))
        .sort((a, b) => b.days - a.days);
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/circumferences */
export function useCircumferences(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-circumferences", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{
        data?: { gender?: string; circumferences?: CircumferenceItem[] };
      }>(`/profile/${id}/circumferences`);
      return res.data?.data ?? { gender: "", circumferences: [] };
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/active-metrics?type=overview */
export function useActiveMetrics(profileId: number | string | null, type?: string) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-active-metrics", id, type],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const params = type ? { type } : {};
      const res = await apiClient.get<{ data?: ActiveMetricItem[] }>(
        `/profile/${id}/active-metrics`,
        { params },
      );
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/recent-metrics?metric= */
export function useRecentMetrics(profileId: number | string | null, metric?: string) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-recent-metrics", id, metric],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const params = metric ? { metric } : {};
      const res = await apiClient.get<{
        data?: { metrics?: RecentMetricPoint[]; label?: string };
      }>(`/profile/${id}/recent-metrics`, { params });
      return res.data?.data ?? { metrics: [], label: "" };
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/graph-data?start_date=&end_date=&plot_type= */
export function useGraphData(
  profileId: number | string | null,
  options: { start: string; end: string; type: string } | null,
) {
  const id = profileId == null ? null : String(profileId);
  const enabled = !!id && !!options?.start && !!options?.end && !!options?.type;
  return useQuery({
    queryKey: ["profile-graph-data", id, options],
    queryFn: async () => {
      if (!id || !options) throw new Error("Profile id and date range required");
      const res = await apiClient.get<{ data?: { metrics?: unknown[] } }>(
        `/profile/${id}/graph-data`,
        {
          params: {
            start_date: options.start,
            end_date: options.end,
            plot_type: options.type,
          },
        },
      );
      return res.data?.data ?? { metrics: [] };
    },
    enabled,
  });
}

/** GET /profile/:id/forms – list of forms assigned to profile */
export function useProfileFormsList(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-forms-list", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ forms?: ProfileFormListItem[] }>(
        `/profile/${id}/forms`,
        { params: { page: 1, perPage: 100 } },
      );
      const forms = res.data?.forms ?? [];
      return [...forms].sort((a, b) =>
        (a.name ?? "").toLowerCase().localeCompare((b.name ?? "").toLowerCase()),
      );
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/forms/:formId – form with inputs; each input has value on the same object.
 * API may return id or input_id for the input identifier. */
export function useProfileFormDetail(
  profileId: number | string | null,
  formId: number | null,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-form-detail", id, formId],
    queryFn: async () => {
      if (!id || formId == null) throw new Error("Profile id and form id required");
      const res = await apiClient.get<ProfileFormDetailResponse>(
        `/profile/${id}/forms/${formId}`,
      );
      return res.data;
    },
    enabled: id != null && id !== "" && formId != null,
  });
}

/** POST /profile/:id – update profile (full or partial payload) */
export function useUpdateProfile(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: Partial<CreateProfilePayload>) => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.post<ProfileDetailResponse>(
        `/profile/${id}`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_DETAIL_KEY, id] });
        queryClient.invalidateQueries({ queryKey: ["profiles-list"] });
      }
    },
    onError: (err: Error) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response
        ?.data?.message;
      toast.error(msg ?? "Failed to update profile.");
    },
  });
}

/** POST /profile/:id/notepad – save notepad text */
export function useSaveProfileNote(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (data: { notepad_text: string }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/notepad`, data);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_DETAIL_KEY, id] });
      }
      toast.success("Note saved.");
    },
    onError: () => {
      toast.error("Failed to save note.");
    },
  });
}

const PROFILE_NOTES_LIST_KEY = "profile-notes-list";

/** GET /profile/:id/notes – journal notes list (paginated) */
export function useProfileNotesList(
  profileId: number | string | null,
  params: { page?: number; perPage?: number; sort?: string; dir?: "asc" | "desc" } = {},
) {
  const id = profileId == null ? null : String(profileId);
  const { page = 1, perPage = 10, sort = "note_date", dir = "desc" } = params;
  return useQuery({
    queryKey: [PROFILE_NOTES_LIST_KEY, id, page, perPage, sort, dir],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<ProfileNotesListResponse>(
        `/profile/${id}/notes`,
        {
          params: {
            page,
            perPage,
            "sortBy[0][name]": sort,
            "sortBy[0][dir]": dir,
          },
        },
      );
      return res.data;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/notes/:noteId – single journal note (for edit) */
export function useProfileNote(
  profileId: number | string | null,
  noteId: number | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-note", id, noteId],
    queryFn: async () => {
      if (!id || noteId == null) throw new Error("Profile id and note id required");
      const res = await apiClient.get<{
        data?: import("@/types/profiles").ProfileNoteItem;
      }>(`/profile/${id}/notes/${noteId}`);
      return res.data?.data;
    },
    enabled: Boolean(id && noteId != null && enabled),
  });
}

/** POST /profile/:id/notes – create journal note */
export function useCreateProfileNote(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (data: {
      note_date?: string;
      note_text: string;
      metric_id?: number | null;
      exercise_id?: number | null;
      is_private?: number;
      [key: string]: unknown;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/notes`, data);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_NOTES_LIST_KEY, id] });
      }
      toast.success("Note created.");
    },
    onError: () => {
      toast.error("Failed to create note.");
    },
  });
}

/** PUT /profile/:id/notes/:noteId – update journal note */
export function useUpdateProfileNote(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (data: {
      id: number;
      note_date?: string;
      note_text: string;
      metric_id?: number | null;
      exercise_id?: number | null;
      is_private?: number;
      [key: string]: unknown;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.put(`/profile/${id}/notes/${data.id}`, data);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_NOTES_LIST_KEY, id] });
        queryClient.invalidateQueries({ queryKey: ["profile-note", id] });
      }
      toast.success("Note updated.");
    },
    onError: () => {
      toast.error("Failed to update note.");
    },
  });
}

/** DELETE /profile/:id/notes/mass-destroy – delete journal notes */
export function useDeleteProfileNotes(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.delete(`/profile/${id}/notes/mass-destroy`, {
        data: { ids },
      });
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_NOTES_LIST_KEY, id] });
      }
      toast.success("Note(s) deleted.");
    },
    onError: () => {
      toast.error("Failed to delete note(s).");
    },
  });
}

/** PUT /profile/:id/forms/:formId – update profile form answers */
export function useUpdateProfileForm(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (params: {
      form_id: number;
      answers: Array<{
        input_id: number;
        value: string | number | null | ParqSignatureFile;
      }>;
    }) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.put(
        `/profile/${id}/forms/${params.form_id}`,
        { form_id: params.form_id, answers: params.answers },
        { params: { is_all_required: 0 } },
      );
    },
    onSuccess: (_, variables) => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: [PROFILE_DETAIL_KEY, id] });
        queryClient.invalidateQueries({
          queryKey: ["profile-form-detail", id, variables.form_id],
        });
      }
      toast.success("Form saved.");
    },
    onError: () => {
      toast.error("Failed to save form.");
    },
  });
}

/** GET /profile/:id/metrics – list of metrics with is_show, days_between, assessment */
export function useProfileMetrics(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-metrics", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ data?: ProfileMetricItem[] }>(
        `/profile/${id}/metrics`,
      );
      return res.data?.data ?? [];
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profile/:id/exercises – list exercises for profile (e.g. for notes) */
export function useProfileExercises(
  profileId: number | string | null,
  params?: { page?: number; perPage?: number },
) {
  const id = profileId == null ? null : String(profileId);
  const { page = 1, perPage = 1000 } = params ?? {};
  return useQuery({
    queryKey: ["profile-exercises", id, page, perPage],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<{ exercises?: ProfileExerciseItem[] }>(
        `/profile/${id}/exercises`,
        { params: { page, perPage } },
      );
      return res.data?.exercises ?? [];
    },
    enabled: id != null && id !== "",
  });
}

/** POST /profile/:id/metrics – update single metric (is_show, days_between) */
export function useUpdateProfileMetric(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: ProfileMetricUpdatePayload) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/metrics`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: ["profile-metrics", id] });
      }
      toast.success("Metric updated.");
    },
    onError: () => {
      toast.error("Failed to update metric.");
    },
  });
}

/** GET /profile/:id/goals – profile goals */
export function useProfileGoals(profileId: number | string | null) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-goals", id],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const res = await apiClient.get<ProfileGoalsResponse>(`/profile/${id}/goals`);
      return res.data.data;
    },
    enabled: id != null && id !== "",
  });
}

/** POST /profile/:id/goals/all – update all goals */
export function useUpdateProfileGoals(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);
  return useMutation({
    mutationFn: async (payload: SaveProfileGoalPayload[]) => {
      if (!id) throw new Error("Profile id required");
      await apiClient.post(`/profile/${id}/goals/all`, payload);
    },
    onSuccess: () => {
      if (id) {
        queryClient.invalidateQueries({ queryKey: ["profile-goals", id] });
      }
      toast.success("Goals updated.");
    },
    onError: () => {
      toast.error("Failed to update goals.");
    },
  });
}
