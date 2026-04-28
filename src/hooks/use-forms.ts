import { apiClient } from "@/lib/api-client";
import type {
  CreateFormPayload,
  FormDetail,
  FormsResponse,
  UseFormsParams,
} from "@/types/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useForms({
  search = "",
  page = 1,
  perPage = 10,
  sort,
  sortBy,
}: UseFormsParams = {}) {
  return useQuery<FormsResponse>({
    queryKey: [...["forms"], search, page, perPage, sort, sortBy],
    queryFn: async () => {
      const res = await apiClient.get<FormsResponse>("/account/forms", {
        params: {
          search,
          page,
          perPage,
          sort,
          sortBy,
        },
        timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
      });

      return res.data;
    },
  });
}
export function useFormDetail(formId: number | null) {
  return useQuery<FormDetail, Error>({
    queryKey: ["form", formId],
    enabled: !!formId,
    queryFn: async () => {
      const res = await apiClient.get<{ data: FormDetail }>(`/account/forms/${formId}`);
      return res.data.data;
    },
  });
}

export function useCreateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateFormPayload) => {
      const res = await apiClient.post("/account/forms", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["form"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["forms"], exact: false });
    },
    onError: (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors) {
        // Flatten all messages and show in toast
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });
}
export function useUpdateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      formId,
      payload,
    }: {
      formId: number;
      payload: Partial<CreateFormPayload>;
    }) => {
      const res = await apiClient.put(`/account/forms/${formId}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["form"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["forms"], exact: false });
    },
    onError: (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors) {
        // Flatten all messages and show in toast
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });
}

export function useDeleteForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formId: number) => {
      const res = await apiClient.delete(`/account/forms/${formId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["form"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["forms"], exact: false });
    },
    onError: (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors) {
        // Flatten all messages and show in toast
        Object.values(errors)
          .flat()
          .forEach((msg) => toast.error(String(msg)));
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });
}

export function useDeleteForms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map((id) => apiClient.delete(`/account/forms/${id}`)));
    },
    onSuccess: (_data, ids) => {
      toast.success(`${ids.length} form(s) deleted`);
      queryClient.invalidateQueries({ queryKey: ["form"], exact: false });
      queryClient.invalidateQueries({ queryKey: ["forms"], exact: false });
    },
    onError: () => {
      toast.error("Failed to delete forms");
    },
  });
}

export async function fetchFormPdf(formId: number): Promise<string | null> {
  try {
    const res = await apiClient.get<{ data: { path: string } }>(
      `account/forms/${formId}/pdf`,
    );
    return res.data?.data?.path ?? null;
  } catch {
    return null;
  }
}
