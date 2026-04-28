"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  CreateGroupPayload,
  DeleteGroupsPayload,
  Group,
  GroupDetailResponse,
  GroupFormFieldsResponse,
  GroupListResponse,
  UpdateGroupPayload,
  UploadFileResponse,
} from "@/types/groups";
import { apiClient } from "@/lib/api-client";
import { db, type LocalGroup } from "@/lib/db";

export type {
  Group,
  GroupDetailResponse,
  GroupDetailField,
  GroupFormFieldOption,
  GroupFormFieldsResponse,
  GroupListResponse,
  CreateGroupPayload,
  UpdateGroupPayload,
  DeleteGroupsPayload,
  UploadFileResponse,
} from "@/types/groups";

// ---------------------------------------------------------------------------
// Helpers – map API group to LocalGroup; read from IndexedDB
// ---------------------------------------------------------------------------

function apiGroupToLocal(g: Record<string, unknown>): LocalGroup {
  return {
    id: g.id as number,
    name: (g.name as string) ?? "",
    description: (g.description as string) ?? null,
    primary_color: (g.primary_color as string) ?? null,
    supervisor: Array.isArray(g.supervisor) ? (g.supervisor as string[]) : [],
    total_staff: (g.total_staff as number) ?? 0,
    total_profiles: (g.total_profiles as number) ?? 0,
  };
}

function localToGroup(g: LocalGroup): Group {
  return {
    id: g.id,
    name: g.name,
    description: g.description,
    primary_color: g.primary_color,
    supervisor: g.supervisor ?? [],
    total_staff: g.total_staff,
    total_profiles: g.total_profiles,
    _pending: !!(g._pendingCreate || g._pendingUpdate),
  };
}

async function readLocalGroups(): Promise<Group[]> {
  try {
    const all = await db.groups.toArray();
    const filtered = all.filter((g) => !g._pendingDelete);
    return filtered.map(localToGroup);
  } catch {
    return [];
  }
}

const GROUPS_QUERY_KEY = ["groups-list"];

function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

/** Update the groups list in React Query cache from IndexedDB so UI shows latest (e.g. after offline mutation). */
async function syncListFromIndexedDB(queryClient: ReturnType<typeof useQueryClient>) {
  const groups = await readLocalGroups();
  queryClient.setQueryData<GroupListResponse>(GROUPS_QUERY_KEY, {
    success: true,
    data: groups,
  });
}

// ---------------------------------------------------------------------------
// Groups list – online: fetch API, write exact copy to db.groups; offline: read db.groups
// ---------------------------------------------------------------------------

export function useGroupsList() {
  return useQuery<GroupListResponse, Error>({
    queryKey: GROUPS_QUERY_KEY,
    queryFn: async () => {
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
      if (isOffline) {
        const groups = await readLocalGroups();
        return { success: true, data: groups };
      }
      try {
        const res = await apiClient.get<GroupListResponse>("/groups", {
          timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
        });
        const data = res.data;
        const list = Array.isArray(data?.data) ? data.data : [];
        const localRows: LocalGroup[] = list.map((g) =>
          apiGroupToLocal(g as unknown as Record<string, unknown>),
        );
        try {
          await db.groups.clear();
          if (localRows.length > 0) await db.groups.bulkPut(localRows);
        } catch {
          // ignore
        }
        return {
          success: true,
          data: list.map((g) =>
            localToGroup(apiGroupToLocal(g as unknown as Record<string, unknown>)),
          ),
        };
      } catch {
        const groups = await readLocalGroups();
        return { success: true, data: groups };
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Create – online: call API then sync list; offline: write IndexedDB + enqueue, then sync list
// ---------------------------------------------------------------------------

export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation<Group, Error, CreateGroupPayload>({
    mutationFn: async (variables) => {
      if (isOnline()) {
        // Online: call API, then update IndexedDB and list
        const res = await apiClient.post<
          | GroupListResponse
          | {
              data?: {
                id?: number;
                name?: string;
                description?: string;
                primary_color?: string;
                supervisor?: string[];
                total_staff?: number;
                total_profiles?: number;
              };
            }
        >("/groups", {
          name: variables.name,
          description: variables.description,
          supervisor: variables.supervisor,
          staff: variables.staff,
          primary_color: variables.primary_color,
          file_id: variables.file_id,
        });
        const raw = res.data as unknown;
        const body =
          raw && typeof raw === "object" && "data" in raw
            ? (raw as { data: unknown }).data
            : raw;
        const created =
          body && typeof body === "object" && body !== null && "id" in body
            ? (body as {
                id: number;
                name?: string;
                description?: string;
                primary_color?: string;
                supervisor?: string[];
                total_staff?: number;
                total_profiles?: number;
              })
            : null;
        if (created?.id != null) {
          await db.groups.put(
            apiGroupToLocal(created as unknown as Record<string, unknown>),
          );
        }
        await syncListFromIndexedDB(queryClient);
        const groupRow = created
          ? apiGroupToLocal(created as unknown as Record<string, unknown>)
          : {
              id: 0,
              name: variables.name,
              description: variables.description ?? null,
              primary_color: variables.primary_color ?? null,
              supervisor: [] as string[],
              total_staff: variables.staff.length,
              total_profiles: 0,
            };
        return localToGroup(groupRow);
      }

      // Offline: write to IndexedDB, enqueue for later sync, then refresh list cache so UI shows it
      const tempId = -Date.now();
      const local: LocalGroup = {
        id: tempId,
        name: variables.name,
        description: variables.description,
        primary_color: variables.primary_color ?? null,
        supervisor: [],
        total_staff: variables.staff.length,
        total_profiles: 0,
        supervisor_ids: variables.supervisor,
        staff_ids: variables.staff,
        file_id: variables.file_id ?? null,
        _pendingCreate: true,
      };
      await db.groups.put(local);
      await apiClient.enqueueMutation({
        entityType: "groups",
        entityLocalId: tempId,
        operation: "create",
        payload: variables,
        endpoint: "/groups",
      });
      await syncListFromIndexedDB(queryClient);
      return localToGroup(local);
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}

// ---------------------------------------------------------------------------
// Update – online: call API then sync list; offline: write IndexedDB + enqueue, then sync list
// ---------------------------------------------------------------------------

export function useUpdateGroup() {
  const queryClient = useQueryClient();

  return useMutation<Group, Error, UpdateGroupPayload>({
    mutationFn: async (variables) => {
      if (isOnline()) {
        await apiClient.put(`/groups/${variables.id}`, {
          id: variables.id,
          name: variables.name,
          description: variables.description,
          supervisor: variables.supervisor,
          staff: variables.staff,
          primary_color: variables.primary_color,
          file_id: variables.file_id,
        });
        const existing = await db.groups.get(variables.id);
        if (existing) {
          await db.groups.put({
            ...existing,
            name: variables.name,
            description: variables.description,
            primary_color: variables.primary_color,
            total_staff: variables.staff.length,
            supervisor_ids: variables.supervisor,
            staff_ids: variables.staff,
            file_id: variables.file_id ?? null,
            _pendingUpdate: false,
          });
        }
        await syncListFromIndexedDB(queryClient);
        const updatedRow: LocalGroup = existing
          ? {
              ...existing,
              name: variables.name,
              description: variables.description,
              primary_color: variables.primary_color,
              total_staff: variables.staff.length,
              supervisor_ids: variables.supervisor,
              staff_ids: variables.staff,
              file_id: variables.file_id ?? null,
            }
          : {
              id: variables.id,
              name: variables.name,
              description: variables.description,
              primary_color: variables.primary_color,
              supervisor: [],
              total_staff: variables.staff.length,
              total_profiles: 0,
              supervisor_ids: variables.supervisor,
              staff_ids: variables.staff,
              file_id: variables.file_id ?? null,
            };
        return localToGroup(updatedRow);
      }

      const existing = await db.groups.get(variables.id);
      if (!existing) throw new Error("Group not found");
      const updated: LocalGroup = {
        ...existing,
        name: variables.name,
        description: variables.description,
        primary_color: variables.primary_color,
        total_staff: variables.staff.length,
        supervisor_ids: variables.supervisor,
        staff_ids: variables.staff,
        file_id: variables.file_id ?? null,
        _pendingUpdate: true,
      };
      await db.groups.put(updated);
      await apiClient.enqueueMutation({
        entityType: "groups",
        operation: "update",
        payload: variables,
        endpoint: `/groups/${variables.id}`,
      });
      await syncListFromIndexedDB(queryClient);
      return localToGroup(updated);
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}

// ---------------------------------------------------------------------------
// Delete – online: call API then remove from IndexedDB and sync list; offline: mark/remove in IndexedDB + enqueue, then sync list
// ---------------------------------------------------------------------------

export function useDeleteGroups() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, DeleteGroupsPayload>({
    mutationFn: async (variables) => {
      if (isOnline()) {
        const serverIds = variables.groups.filter((id) => id > 0);
        if (serverIds.length > 0) {
          await apiClient.post("/groups/destroy", { groups: serverIds });
        }
        for (const id of variables.groups) {
          await db.groups.delete(id);
        }
        await syncListFromIndexedDB(queryClient);
        return variables;
      }

      for (const id of variables.groups) {
        if (id < 0) {
          await db.groups.delete(id);
        } else {
          const g = await db.groups.get(id);
          if (g) await db.groups.put({ ...g, _pendingDelete: true });
        }
      }
      const serverIds = variables.groups.filter((id) => id > 0);
      if (serverIds.length > 0) {
        await apiClient.enqueueMutation({
          entityType: "groups",
          operation: "create",
          payload: { groups: serverIds },
          endpoint: "/groups/destroy",
        });
      }
      await syncListFromIndexedDB(queryClient);
      return variables;
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}

// ---------------------------------------------------------------------------
// File upload – online: API; offline: store in offlineFiles, return temp id
// ---------------------------------------------------------------------------

export function useUploadFile() {
  return useMutation<UploadFileResponse, Error, File>({
    mutationFn: async (file: File) => {
      if (!isOnline()) {
        const localId = await db.offlineFiles.add({
          fileName: file.name,
          mimeType: file.type,
          blob: file,
          createdAt: new Date().toISOString(),
        });
        return {
          data: {
            id: -Number(localId),
            file_name: file.name,
            extension: "",
            path: "",
            thumbnail_path: "",
          },
        };
      }
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiClient.post<UploadFileResponse>("/upload-file", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
  });
}

/** Resolve logo URL: offline file → object URL from blob; server file → path (use ProfileImage for auth). */
export async function resolveLogoUrl(
  fileId: number | null,
  serverPath: string | null,
): Promise<string | null> {
  if (fileId == null) return serverPath ?? null;
  if (fileId > 0) return serverPath ?? null;
  const localId = -fileId;
  const entry = await db.offlineFiles.get(localId);
  if (!entry?.blob) return null;
  return URL.createObjectURL(entry.blob);
}

// ---------------------------------------------------------------------------
// Form fields – cache in formOptions for offline
// ---------------------------------------------------------------------------

const FORM_FIELDS_KEY = "groups-fields";

export function useGroupFormFields() {
  return useQuery<GroupFormFieldsResponse, Error>({
    queryKey: [FORM_FIELDS_KEY],
    queryFn: async () => {
      if (!isOnline()) {
        const cached = await db.formOptions.get(FORM_FIELDS_KEY);
        if (cached) return cached.data as GroupFormFieldsResponse;
        return { success: true, data: [] };
      }
      try {
        const res = await apiClient.get<GroupFormFieldsResponse>("/groups/create");
        const data = res.data;
        await db.formOptions.put({
          key: FORM_FIELDS_KEY,
          data,
          cachedAt: new Date().toISOString(),
        });
        return data;
      } catch {
        const cached = await db.formOptions.get(FORM_FIELDS_KEY);
        if (cached) return cached.data as GroupFormFieldsResponse;
        return { success: true, data: [] };
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Group detail – for edit form (server id only; offline group use db.groups)
// ---------------------------------------------------------------------------

export function useGroupDetail(id: number | null) {
  return useQuery<GroupDetailResponse, Error>({
    queryKey: ["group-detail", String(id)],
    queryFn: async () => {
      if (id === null || id <= 0) return { success: true, data: [] };
      const res = await apiClient.get<GroupDetailResponse>(`/groups/${id}`);
      return res.data;
    },
    enabled: id !== null && id > 0,
  });
}

/** Get local group from IndexedDB for offline-created/updated group (e.g. edit form). */
export async function getLocalGroup(id: number): Promise<LocalGroup | undefined> {
  return db.groups.get(id);
}
