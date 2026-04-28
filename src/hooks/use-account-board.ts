"use client";

import type { AccountBoardResponse } from "@/types/account";
import { useApiFetch } from "./api-hook";

export type { AccountBoardItem, AccountBoardResponse } from "@/types/account";

export function useAccountBoard() {
  return useApiFetch<AccountBoardResponse>({
    key: "account-board",
    url: "/account-board",
    enabled: true,
  });
}
