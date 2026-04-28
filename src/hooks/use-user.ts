"use client";

import type { UserResponse } from "@/types/user";
import { useApiFetch } from "./api-hook";
import { apiClient } from "@/lib/api-client";
import { useMutation } from "@tanstack/react-query";
export type { User, UserResponse } from "@/types/user";

/** GET /api/user – current user, cached globally (call after login like useAccount) */
export function useUser(enabled = true) {
  return useApiFetch<UserResponse>({
    key: ["user"],
    url: "/user",
    enabled,
  });
}

export function useSetUserPhoto() {
  return useMutation<unknown, Error, { profileId: number; fileId: number }>({
    mutationFn: async ({ profileId, fileId }) => {
      await apiClient.post(`/user/${profileId}/avatar`, { file_id: fileId });
    },
  });
}
