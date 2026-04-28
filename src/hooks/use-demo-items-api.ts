"use client";

import type { CreateDemoItemPayload, DemoItemApi } from "@/types/demo";
import { useApiFetch, useApiMutation } from "./api-hook";

export type { DemoItemApi, CreateDemoItemPayload } from "@/types/demo";

export function useDemoItemsListApi(enabled = true) {
  return useApiFetch<DemoItemApi[]>(
    {
      key: ["demo-items-api"],
      url: "/demo-items",
      enabled,
    },
    { staleTime: 10_000 },
  );
}

export function useCreateDemoItemApi() {
  return useApiMutation<DemoItemApi, CreateDemoItemPayload>({
    url: "/demo-items",
    method: "POST",
    invalidateKeys: ["demo-items-api"],
    showSuccessToast: false,
  });
}
