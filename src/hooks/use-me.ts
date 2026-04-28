"use client";

import type { MeResponse } from "@/types/account";
import { useApiFetch } from "./api-hook";

export type { MeResponse } from "@/types/account";

export function useMe(enabled = true) {
  return useApiFetch<MeResponse>(
    {
      key: ["me"],
      url: "/me",
      enabled,
    },
    {
      retry: false,
      staleTime: 60_000,
    },
  );
}
