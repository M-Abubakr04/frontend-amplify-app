import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DemoItemsState, DemoItemView } from "@/types/demo";
import { apiClient } from "./api-client";
import { db, type LocalEntity } from "./db";

export type { DemoItemView, DemoItemsState } from "@/types/demo";

const DEMO_ITEMS_QUERY_KEY = ["demo-items"];

async function readDemoItemsFromDexie(): Promise<DemoItemsState> {
  const entities = await db.entities
    .where("type")
    .equals("demo-item")
    .and((e: LocalEntity) => !e.deleted)
    .sortBy("updatedAt");

  const pending = await db.pendingMutations
    .where("entityType")
    .equals("demo-items")
    .toArray();

  const pendingLocalIds = new Set(
    pending
      .map((m) => m.entityLocalId)
      .filter((id): id is number => typeof id === "number"),
  );

  const items: DemoItemView[] = entities.map((e) => ({
    id: e.id!,
    text: (e.payload as { text?: string } | null)?.text ?? "",
    synced: !pendingLocalIds.has(e.id!),
  }));

  return {
    items,
    pendingCount: pending.length,
  };
}

async function loadDemoItemsWithServerSync(): Promise<DemoItemsState> {
  if (typeof window !== "undefined" && navigator.onLine) {
    const response =
      await apiClient.get<{ id: string; text: string; updatedAt: string }[]>(
        "/api/demo-items",
      );

    const serverItems = response.data;

    await db.transaction("rw", db.entities, async () => {
      for (const item of serverItems) {
        const existing = await db.entities
          .where({
            type: "demo-item",
            remoteId: item.id,
          })
          .first();

        if (existing) {
          await db.entities.update(existing.id!, {
            payload: { text: item.text },
            updatedAt: item.updatedAt,
            deleted: false,
          });
        } else {
          await db.entities.add({
            type: "demo-item",
            remoteId: item.id,
            payload: { text: item.text },
            updatedAt: item.updatedAt,
            deleted: false,
          });
        }
      }
    });
  }

  return readDemoItemsFromDexie();
}

export function useDemoItemsQuery() {
  return useQuery<DemoItemsState>({
    queryKey: DEMO_ITEMS_QUERY_KEY,
    queryFn: loadDemoItemsWithServerSync,
  });
}

export function useCreateDemoItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (text: string) => {
      const value = text.trim();
      if (!value) return;

      const now = new Date().toISOString();

      const localId = await db.entities.add({
        type: "demo-item",
        payload: { text: value },
        updatedAt: now,
        remoteId: null,
        deleted: false,
      });

      await apiClient.enqueueMutation({
        entityType: "demo-items",
        entityLocalId: localId,
        operation: "create",
        payload: { text: value },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: DEMO_ITEMS_QUERY_KEY,
      });
    },
  });
}
