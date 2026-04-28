import Dexie, { type EntityTable } from "dexie";

import type {
  ApiCacheEntry,
  FormOptionEntry,
  LocalEntity,
  LocalGroup,
  LocalUser,
  OfflineFile,
  PendingMutation,
} from "@/types/db";

export type {
  ApiCacheEntry,
  FormOptionEntry,
  LocalEntity,
  LocalGroup,
  LocalUser,
  OfflineFile,
  PendingMutation,
};

export class AppDatabase extends Dexie {
  entities!: EntityTable<LocalEntity, "id">;
  pendingMutations!: EntityTable<PendingMutation, "id">;
  apiCache!: EntityTable<ApiCacheEntry, "key">;
  formOptions!: EntityTable<FormOptionEntry, "key">;
  groups!: EntityTable<LocalGroup, "id">;
  users!: EntityTable<LocalUser, "id">;
  offlineFiles!: EntityTable<OfflineFile, "localId">;

  constructor() {
    super("trainer_metrics_db");

    this.version(1).stores({
      entities: "++id, remoteId, type, updatedAt, deleted",
      pendingMutations: "++id, entityType, entityLocalId, operation, createdAt",
    });

    this.version(2).stores({
      entities: "++id, remoteId, type, updatedAt, deleted",
      pendingMutations: "++id, entityType, entityLocalId, operation, createdAt",
      apiCache: "key, url, cachedAt",
    });

    // v4 (current): had groups/offlineFiles dropped
    this.version(4).stores({
      entities: "++id, remoteId, type, updatedAt, deleted",
      pendingMutations: "++id, entityType, entityLocalId, operation, createdAt",
      apiCache: "key, url, cachedAt",
      formOptions: "key, cachedAt",
      groups: null,
      offlineFiles: null,
    });

    // v5: re-add groups & offlineFiles for offline-first
    this.version(5).stores({
      entities: "++id, remoteId, type, updatedAt, deleted",
      pendingMutations: "++id, entityType, entityLocalId, operation, createdAt",
      apiCache: "key, url, cachedAt",
      formOptions: "key, cachedAt",
      groups: "id, name",
      offlineFiles: "++localId, createdAt",
    });

    // v6: add users for offline-first
    this.version(6).stores({
      entities: "++id, remoteId, type, updatedAt, deleted",
      pendingMutations: "++id, entityType, entityLocalId, operation, createdAt",
      apiCache: "key, url, cachedAt",
      formOptions: "key, cachedAt",
      groups: "id, name",
      users: "id, email",
      offlineFiles: "++localId, createdAt",
    });
  }
}

export const db = new AppDatabase();

/** Open (or create) the database. Call after login so IndexedDB is ready for the session. */
export async function ensureDbOpen(): Promise<void> {
  await db.open();
}
