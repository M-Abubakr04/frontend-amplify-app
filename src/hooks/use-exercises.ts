import { apiClient } from "@/lib/api-client";
import {
  COLUMN_API_PARAM,
  CreateExercisePayload,
  DictionaryResponse,
  ExerciseDetail,
  ExerciseDetailResponse,
  ExercisesResponse,
  UpdateExercisePayload,
  UseDictionaryParams,
  UseExercisesParams,
} from "@/types/exercise";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useExercises({
  search = "",
  page = 1,
  perPage = 10,
  sort,
  sortBy,
  columnFilter = null,
  columnValue = null,
}: UseExercisesParams = {}) {
  return useQuery<ExercisesResponse>({
    queryKey: [
      "exercises",
      search,
      page,
      perPage,
      sort,
      sortBy,
      columnFilter,
      columnValue,
    ],

    queryFn: async () => {
      const params: Record<string, string | number | undefined> = {
        search,
        page,
        perPage,
        sort,
        sortBy,
      };

      if (columnFilter && columnValue != null) {
        const paramName = COLUMN_API_PARAM[columnFilter];
        params[paramName] = columnValue;
      }

      const res = await apiClient.get<ExercisesResponse>("/account/exercises", {
        params,
        timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
      });

      return res.data;
    },
  });
}

export function useDictionary({
  body_segments = true,
  equipment = true,
  forces = true,
  mechanics = true,
  muscles = true,
}: UseDictionaryParams = {}) {
  return useQuery<DictionaryResponse>({
    queryKey: ["dictionary", body_segments, equipment, forces, mechanics, muscles],
    queryFn: async () => {
      const res = await apiClient.get<DictionaryResponse>("/dictionary", {
        params: {
          body_segments: body_segments ? 1 : undefined,
          equipment: equipment ? 1 : undefined,
          forces: forces ? 1 : undefined,
          mechanics: mechanics ? 1 : undefined,
          muscles: muscles ? 1 : undefined,
        },
        timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
      });

      return res.data;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
}

export function useCreateExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateExercisePayload) => {
      const res = await apiClient.post("/account/exercises", payload);
      return res.data;
    },

    onSuccess: () => {
      toast.success("Exercise created successfully");
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
    },

    onError: (err: any) => {
      const errors = err?.response?.data?.errors;

      if (errors) {
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });
}
export function useExercise(id?: number) {
  return useQuery<ExerciseDetail>({
    queryKey: ["exercise", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await apiClient.get<ExerciseDetailResponse>(
        `/account/exercises/${id}`,
        {
          timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
        },
      );

      return res.data.data;
    },
  });
}
export function useUpdateExercise(id: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateExercisePayload) => {
      const res = await apiClient.put(`/account/exercises/${id}`, payload);
      return res.data;
    },

    onSuccess: () => {
      toast.success("Exercise updated successfully");
      queryClient.invalidateQueries({ queryKey: ["exercise", id] });
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
    },

    onError: (err: any) => {
      const errors = err?.response?.data?.errors;

      if (errors) {
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });
}
export function useUploadFile() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await apiClient.post("/upload-file", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      return res.data;
    },
  });
}

export function useDeleteExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.delete("/account/exercises", {
        data: { ids: [id] }, // API expects an array
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Exercise deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["exercises"], exact: false });
    },
    onError: (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors) {
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Failed to delete exercise");
      }
    },
  });
}

export function useDeleteExercises() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const res = await apiClient.delete("/account/exercises", { data: { ids } });
      return res.data;
    },
    onSuccess: (_data, ids) => {
      toast.success(`${ids.length} exercise(s) deleted`);
      queryClient.invalidateQueries({ queryKey: ["exercises"], exact: false });
    },
    onError: () => {
      toast.error("Failed to delete exercises");
    },
  });
}

export async function fetchExercisePdf(exerciseId: number): Promise<string | null> {
  try {
    const res = await apiClient.get<{ data: { path: string } }>(
      `account/exercises/${exerciseId}/pdf`,
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}
