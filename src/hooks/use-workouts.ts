"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type {
  ExerciseDetailResponse,
  ExercisesListResponse,
  PreviousExerciseResponse,
  WorkoutDetailResponse,
  WorkoutSubmitPayload,
  WorkoutsListParams,
  WorkoutsListResponse,
} from "@/types/workouts";

const PROFILE_PROGRAMS_LIST_KEY = "profile-programs-list";

// ── Exercises ───────────────────────────────────────────────────────────────────

/** GET /account/exercises/list — all exercises for the dropdown */
export function useExercisesDropdown(enabled = true) {
  return useQuery({
    queryKey: ["exercises-dropdown"],
    queryFn: async () => {
      const res = await apiClient.get<ExercisesListResponse>(
        "/account/exercises/list",
        { params: { perPage: 1000 } },
      );
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000, // cache for 5 min
  });
}

/** GET /account/exercises/:id — full exercise detail for sidebar */
export function useExerciseDetail(exerciseId: number | null) {
  return useQuery({
    queryKey: ["exercise-detail", exerciseId],
    queryFn: async () => {
      if (!exerciseId) throw new Error("Exercise id required");
      const res = await apiClient.get<ExerciseDetailResponse>(
        `/account/exercises/${exerciseId}`,
      );
      return res.data;
    },
    enabled: exerciseId != null,
  });
}

// ── Fetch workout for edit ──────────────────────────────────────────────────────

/** GET /account/workouts/:id — fetch workout (edit without program) */
export function useFetchWorkout(workoutId: number | null) {
  return useQuery({
    queryKey: ["workout-detail", workoutId],
    queryFn: async () => {
      if (!workoutId) throw new Error("Workout id required");
      const res = await apiClient.get<WorkoutDetailResponse>(
        `/account/workouts/${workoutId}`,
      );
      return res.data;
    },
    enabled: workoutId != null,
  });
}

/** GET /profile/:profileId/programs/:programId — fetch workout within a program */
export function useFetchProgramWorkout(
  profileId: number | null,
  programId: number | null,
) {
  return useQuery({
    queryKey: ["program-workout-detail", profileId, programId],
    queryFn: async () => {
      if (!profileId || !programId) throw new Error("Profile and program IDs required");
      const res = await apiClient.get<WorkoutDetailResponse>(
        `/profile/${profileId}/programs/${programId}`,
      );
      return res.data;
    },
    enabled: profileId != null && programId != null,
  });
}

// ── Previous exercise sets ──────────────────────────────────────────────────────

/** GET /profile/:profileId/programs/exercises/:exerciseId — last session's sets */
export async function fetchPreviousExercise(profileId: number, exerciseId: number) {
  try {
    const res = await apiClient.get<PreviousExerciseResponse>(
      `/profile/${profileId}/programs/exercises/${exerciseId}`,
    );
    return res.data?.data?.sets ?? null;
  } catch {
    return null;
  }
}

/** Fetch full exercise detail (non-hook, for imperative use) */
export async function fetchExerciseDetail(exerciseId: number) {
  const res = await apiClient.get<ExerciseDetailResponse>(
    `/account/exercises/${exerciseId}`,
  );
  return res.data.data;
}

// ── Notes ────────────────────────────────────────────────────────────────────────

export async function fetchExerciseNotes(profileId: number, exerciseId: number) {
  try {
    const res = await apiClient.get<{
      success: boolean;
      data: { id: number; note_text: string }[];
    }>(`/profile/${profileId}/notes`, {
      params: { exercise_id: exerciseId },
    });
    const notes = res.data?.data;
    if (notes && notes.length > 0) return notes[0];
    return null;
  } catch {
    return null;
  }
}

export async function createNote(
  profileId: number,
  payload: { exercise_id: number; note_text: string; note_date: string },
) {
  await apiClient.post(`/profile/${profileId}/notes`, payload);
}

export async function updateNote(
  profileId: number,
  payload: { id: number; exercise_id: number; note_text: string; note_date: string },
) {
  await apiClient.put(`/profile/${profileId}/notes/${payload.id}`, payload);
}

export async function deleteNote(profileId: number, noteId: number) {
  await apiClient.delete(`/profile/${profileId}/notes/mass-destroy`, {
    data: { ids: [noteId] },
  });
}

// ── Create workout ──────────────────────────────────────────────────────────────

export function useCreateWorkout(profileId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: WorkoutSubmitPayload) => {
      // 1. Create the workout
      const res = await apiClient.post<{ success: boolean; data: { id: number } }>(
        "/account/workouts",
        data,
      );
      const newId = res.data.data.id;

      // 2. Assign to profile's program
      if (profileId) {
        await apiClient.post(`/profile/${profileId}/programs`, {
          is_unattach_enabled: false,
          programs: [{ id: null, title: "", checked: true, workouts: [{ id: newId }] }],
        });
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Workout created successfully.");
    },
    onError: () => {
      toast.error("Failed to create workout.");
    },
  });
}

// ── Edit workout ────────────────────────────────────────────────────────────────

export function useEditWorkout(profileId: number | null, programId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workoutId,
      data,
    }: {
      workoutId: number;
      data: WorkoutSubmitPayload;
    }) => {
      if (programId && profileId) {
        // Edit within a program context
        await apiClient.put(`/profile/${profileId}/programs/${programId}`, data);
      } else {
        // Edit workout directly
        await apiClient.put(`/account/workouts/${workoutId}`, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Workout saved successfully.");
    },
    onError: () => {
      toast.error("Failed to save workout.");
    },
  });
}

// ── Clone workout ───────────────────────────────────────────────────────────────

export function useCloneWorkout(profileId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      assignmentId,
      data,
      isUntie,
    }: {
      assignmentId: number;
      data: WorkoutSubmitPayload;
      isUntie: boolean;
    }) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.post(
        `/profile/${profileId}/programs/${assignmentId}/clone`,
        data,
        {
          params: {
            complete: 0,
            is_untie_enabled: isUntie ? 1 : 0,
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
      toast.success("Workout saved successfully.");
    },
    onError: () => {
      toast.error("Failed to save workout.");
    },
  });
}

// ── Library workouts list ───────────────────────────────────────────────────────

export const WORKOUTS_LIST_KEY = "workouts-list";

export function useWorkoutsList(params: WorkoutsListParams) {
  return useQuery({
    queryKey: [WORKOUTS_LIST_KEY, params],
    queryFn: async () => {
      const res = await apiClient.get<WorkoutsListResponse>("/account/workouts", {
        params: {
          search: params.search || undefined,
          page: params.page ?? 1,
          perPage: params.perPage ?? 10,
          sort: params.sort || undefined,
          sortBy: params.sortBy || undefined,
          ...(params.creator_ids?.length && {
            "creator_ids[]": params.creator_ids,
          }),
          ...(params.program_ids?.length && {
            "program_ids[]": params.program_ids,
          }),
        },
      });
      return res.data;
    },
  });
}

export function useDeleteWorkouts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: number[]) => {
      await apiClient.delete("/account/workouts", { data: { ids } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WORKOUTS_LIST_KEY] });
      toast.success("Workout(s) deleted successfully.");
    },
    onError: () => {
      toast.error("Failed to delete workout(s).");
    },
  });
}

// ── Complete workout ────────────────────────────────────────────────────────────

export function useCompleteWorkout(profileId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (workoutIds: number[]) => {
      if (!profileId) throw new Error("Profile id required");
      await apiClient.post(`/profile/${profileId}/programs/status`, {
        workout_ids: workoutIds,
        is_completed: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [PROFILE_PROGRAMS_LIST_KEY, profileId],
      });
    },
    onError: () => {
      toast.error("Failed to mark workout as complete.");
    },
  });
}

export async function fetchWorkoutPdf(workoutId: number): Promise<string | null> {
  try {
    const res = await apiClient.get<{ data: { path: string } }>(
      `account/workouts/${workoutId}/pdf`,
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}
