"use client";

import type { AccountResponse } from "@/types/account";
import { useApiFetch } from "./api-hook";

export type { Account, AccountResponse } from "@/types/account";

/** GET /api/account – account details, cached globally */
export function useAccount(enabled = true) {
  return useApiFetch<AccountResponse>({
    key: ["account"],
    url: "/account",
    enabled,
  });
}

/** Convenience hook for just the numeric account id */
export function useAccountId(enabled = true): number | null {
  const { data } = useAccount(enabled);
  return data?.data?.id ?? null;
}
