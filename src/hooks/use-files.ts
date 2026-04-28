"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  GalleryItem,
  GalleryListResponse,
  UploadedFileResponse,
  UseProfileGalleryListParams,
  UpdateGalleryPayload,
} from "@/types/files";
import { apiClient } from "@/lib/api-client";

/**
 * Profile gallery – matches old web-app (public/web-app) file.crud + profile.crud getImg.
 * List: GET profile/:id/gallery?perPage, page, search, media_type, sortBy[0][name], sortBy[0][dir].
 * Response: data[] (nested file.thumbnail_path, file.path), meta (current_page, last_page, total, from, to).
 * Thumbnail URLs (e.g. /api/storage/thumb/:id) require auth: use ProfileImage or useBlobImageUrl to fetch with apiClient (Bearer).
 * Upload: POST /upload-file then POST profile/:id/gallery with { file_data: { id, name }, test_date, format, is_progress?: 1 }.
 * Delete: DELETE profile/:id/gallery/:id. Mass: DELETE profile/:id/gallery/mass/destroy { ids }.
 */

function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

/** API returns { id, test_date, media_type, file: { file_name, path, thumbnail_path, ... }, created_at }. Normalize to flat GalleryItem. */
function normalizeGalleryItem(raw: Record<string, unknown>): GalleryItem {
  const file = raw.file as Record<string, unknown> | undefined;
  const fileName =
    (file?.file_name as string) ??
    (raw.file_name as string) ??
    (raw.name as string) ??
    "";
  return {
    id: (raw.id as number) ?? 0,
    name: fileName,
    file_name: fileName,
    path: (file?.path as string) ?? (raw.path as string) ?? "",
    thumbnail_path:
      (file?.thumbnail_path as string) ?? (raw.thumbnail_path as string) ?? "",
    created_at: (file?.created_at as string) ?? (raw.created_at as string) ?? "",
    test_date: (raw.test_date as string) ?? "",
    format: (file?.extension as string) ?? (raw.format as string) ?? "",
    extension: (file?.extension as string) ?? (raw.extension as string) ?? "",
    media_type: (raw.media_type as string) ?? "",
    size: (file?.size as number) ?? (raw.size as number) ?? 0,
    mime_type: (raw.mime_type as string) ?? "",
    is_progress: (raw.is_progress as number) ?? 0,
  };
}

function profileGalleryQueryKey(
  profileId: number | null,
  params: {
    page: number;
    perPage: number;
    search: string;
    sort: string;
    dir: string;
    media_type: string;
  },
) {
  return ["profile-gallery", profileId, params] as const;
}

export function useProfileGalleryList(
  profileId: number | string | null,
  params: UseProfileGalleryListParams = {},
) {
  const id = profileId == null ? null : String(profileId);
  const {
    page = 1,
    perPage = 10,
    search = "",
    sort = "test_date",
    dir = "desc",
    media_type = "images",
  } = params;

  return useQuery<GalleryListResponse, Error>({
    queryKey: profileGalleryQueryKey(profileId ? Number(profileId) : null, {
      page,
      perPage,
      search,
      sort,
      dir,
      media_type,
    }),
    queryFn: async () => {
      if (!id)
        return {
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
        };
      if (!isOnline()) {
        return {
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: perPage, total: 0 },
        };
      }
      const res = await apiClient.get<{
        data?: unknown[];
        meta?: GalleryListResponse["meta"];
      }>(`/profile/${id}/gallery`, {
        params: {
          "sortBy[0][name]": sort,
          "sortBy[0][dir]": dir,
          perPage,
          page,
          media_type,
          ...(search.trim() ? { search: search.trim() } : {}),
        },
        timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
      });
      const data = res.data;
      const list = Array.isArray(data?.data) ? data.data : [];
      const meta = data?.meta ?? {
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
      };
      return {
        data: list.map((f) => normalizeGalleryItem(f as Record<string, unknown>)),
        meta,
      };
    },
    enabled: !!id,
  });
}

/** Upload: 1) POST /upload-file with file → id, 2) POST profile/:id/gallery with file_data.id, test_date, format, is_progress (optional for images) */
export function useProfileGalleryUpload(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);

  return useMutation<
    unknown,
    Error,
    { file: File; fileName?: string; testDate?: string; isProgress?: boolean }
  >({
    mutationFn: async ({ file, fileName, testDate, isProgress }) => {
      if (!id) throw new Error("Profile ID required");
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await apiClient.post<UploadedFileResponse>(
        "/upload-file",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      const fileData = uploadRes.data?.data;
      if (!fileData?.id) throw new Error("Upload did not return file id");
      const mediaType = (file.type?.split("/")[0] ?? "application") as string;
      const displayName = (
        fileName?.trim() ||
        file.name ||
        fileData.file_name ||
        ""
      ).trim();
      const nameWithExtension =
        displayName || file.name || String(fileData.file_name ?? "");
      const testDateValue = testDate?.trim() || new Date().toISOString().slice(0, 10);
      const payload = {
        file_data: {
          id: fileData.id,
          name: nameWithExtension || `file-${fileData.id}`,
        },
        test_date: testDateValue,
        format: mediaType,
        ...(isProgress && mediaType === "image" ? { is_progress: 1 } : {}),
      };
      await apiClient.post(`/profile/${id}/gallery`, payload);
    },
    onSuccess: () => {
      const pid = profileId ? Number(profileId) : null;
      if (pid != null) {
        queryClient.invalidateQueries({ queryKey: ["profile-gallery", pid] });
      }
      toast.success("File uploaded successfully");
    },
    onError: () => {
      toast.error("Failed to upload file");
    },
  });
}

/** Upload multiple files: same as single upload per file, invalidate once, toast once. Optional onProgress(uploaded, total) for progress bar. */
export function useProfileGalleryUploadMany(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);

  return useMutation<
    { uploaded: number; failed: number },
    Error,
    {
      files: File[];
      testDate?: string;
      onProgress?: (uploaded: number, total: number) => void;
    }
  >({
    mutationFn: async ({ files, testDate, onProgress }) => {
      if (!id) throw new Error("Profile ID required");
      const testDateValue = testDate?.trim() || new Date().toISOString().slice(0, 10);
      const total = files.length;
      let uploaded = 0;
      let failed = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        try {
          const formData = new FormData();
          formData.append("file", file);
          const uploadRes = await apiClient.post<UploadedFileResponse>(
            "/upload-file",
            formData,
            { headers: { "Content-Type": "multipart/form-data" } },
          );
          const fileData = uploadRes.data?.data;
          if (!fileData?.id) throw new Error("Upload did not return file id");
          const mediaType = (file.type?.split("/")[0] ?? "application") as string;
          const nameWithExtension =
            file.name || String(fileData.file_name ?? "") || `file-${fileData.id}`;
          await apiClient.post(`/profile/${id}/gallery`, {
            file_data: { id: fileData.id, name: nameWithExtension },
            test_date: testDateValue,
            format: mediaType,
          });
          uploaded++;
          onProgress?.(uploaded + failed, total);
        } catch {
          failed++;
          onProgress?.(uploaded + failed, total);
        }
      }
      return { uploaded, failed };
    },
    onSuccess: (result, variables) => {
      const pid = profileId ? Number(profileId) : null;
      if (pid != null) {
        queryClient.invalidateQueries({ queryKey: ["profile-gallery", pid] });
      }
      const { uploaded, failed } = result;
      if (failed === 0) {
        toast.success(
          variables.files.length === 1
            ? "File uploaded successfully"
            : `${uploaded} files uploaded successfully`,
        );
      } else if (uploaded > 0) {
        toast.success(`${uploaded} uploaded, ${failed} failed`);
      } else {
        toast.error("Failed to upload files");
      }
    },
    onError: () => {
      toast.error("Failed to upload files");
    },
  });
}

/** Update: PUT profile/:id/gallery/:galleryId with { id, file_data: { id, name }, test_date } */
export function useProfileGalleryUpdate(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);

  return useMutation<unknown, Error, UpdateGalleryPayload>({
    mutationFn: async (payload) => {
      if (!id) throw new Error("Profile ID required");
      await apiClient.put(`/profile/${id}/gallery/${payload.id}`, payload);
    },
    onSuccess: () => {
      const pid = profileId ? Number(profileId) : null;
      if (pid != null) {
        queryClient.invalidateQueries({ queryKey: ["profile-gallery", pid] });
      }
      toast.success("File updated");
    },
    onError: () => {
      toast.error("Failed to update file");
    },
  });
}

export function useProfileGalleryDeleteFile(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);

  return useMutation<unknown, Error, number>({
    mutationFn: async (galleryId: number) => {
      if (!id) throw new Error("Profile ID required");
      await apiClient.delete(`/profile/${id}/gallery/${galleryId}`);
    },
    onSuccess: () => {
      const pid = profileId ? Number(profileId) : null;
      if (pid != null) {
        queryClient.invalidateQueries({ queryKey: ["profile-gallery", pid] });
      }
      toast.success("File deleted");
    },
    onError: () => {
      toast.error("Failed to delete file");
    },
  });
}

/** Mass delete: DELETE profile/:id/gallery/mass/destroy with { ids: number[] } */
export function useProfileGalleryMassDelete(profileId: number | string | null) {
  const queryClient = useQueryClient();
  const id = profileId == null ? null : String(profileId);

  return useMutation<unknown, Error, number[]>({
    mutationFn: async (ids: number[]) => {
      if (!id) throw new Error("Profile ID required");
      await apiClient.delete(`/profile/${id}/gallery/mass/destroy`, { data: { ids } });
    },
    onSuccess: () => {
      const pid = profileId ? Number(profileId) : null;
      if (pid != null) {
        queryClient.invalidateQueries({ queryKey: ["profile-gallery", pid] });
      }
      toast.success("Files deleted");
    },
    onError: () => {
      toast.error("Failed to delete files");
    },
  });
}
