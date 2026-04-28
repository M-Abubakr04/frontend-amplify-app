"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  CreateUserPayload,
  DeleteUsersPayload,
  User,
  UserDetailField,
  UserDetailResponse,
  UserFormFieldsResponse,
  UserListApiResponse,
  UserListResponse,
  UpdateUserPayload,
} from "@/types/users";
import { apiClient } from "@/lib/api-client";
import { db, type LocalUser } from "@/lib/db";

const USERS_LIST_KEY = ["users-list"];
const USERS_CREATE_FIELDS_KEY = ["users-create-fields"];
const USERS_FIELDS_CACHE_KEY = "users-fields";

/** Static type options for offline edit form when no cached form fields */
const DEFAULT_TYPE_OPTIONS = [
  { name: "admin", title: "Admin" },
  { name: "staff", title: "Staff" },
  { name: "supervisor", title: "Supervisor" },
];

function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

/** v2 /users list may return groups as number[] or { id: number }[] */
function normalizeUserGroupIds(value: unknown): number[] {
  if (!value || !Array.isArray(value)) return [];
  return value
    .map((item) =>
      typeof item === "object" && item != null && "id" in item
        ? Number((item as { id: unknown }).id)
        : Number(item),
    )
    .filter((id) => !Number.isNaN(id));
}

function apiUserToLocal(u: Record<string, unknown>): LocalUser {
  return {
    id: (u.id as number) ?? 0,
    email: (u.email as string) ?? "",
    first_name: (u.first_name as string) ?? "",
    last_name: (u.last_name as string) ?? "",
    role: (u.role as string) ?? (u.type as string) ?? "",
    type: (u.type as string) ?? (u.role as string) ?? "",
    name: u.name as string | undefined,
    picture: (u.picture as string | null) ?? null,
    last_login: (u.last_login as string | null) ?? null,
    groups: normalizeUserGroupIds(u.groups),
  };
}

function localToUser(l: LocalUser): User {
  return {
    id: l.id,
    email: l.email,
    first_name: l.first_name,
    last_name: l.last_name,
    role: l.role,
    type: l.type ?? l.role,
    name: l.name,
    picture: l.picture,
    last_login: l.last_login,
    groups: normalizeUserGroupIds(l.groups),
    _pending: !!(l._pendingCreate || l._pendingUpdate),
  };
}

async function readLocalUsers(): Promise<User[]> {
  try {
    const all = await db.users.toArray();
    const filtered = all.filter((u) => !u._pendingDelete);
    return filtered.map(localToUser);
  } catch {
    return [];
  }
}

async function syncListFromIndexedDB(queryClient: ReturnType<typeof useQueryClient>) {
  const users = await readLocalUsers();
  queryClient.setQueryData<UserListResponse>(USERS_LIST_KEY, {
    success: true,
    data: users,
  });
}

export function useUsersList() {
  return useQuery<UserListResponse, Error>({
    queryKey: USERS_LIST_KEY,
    queryFn: async () => {
      if (!isOnline()) {
        const users = await readLocalUsers();
        return { success: true, data: users };
      }
      try {
        const res = await apiClient.get<UserListApiResponse>("/users", {
          baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
          timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "4000"),
        });
        const raw = res.data;
        const list = Array.isArray(raw?.list) ? raw.list : [];
        const localRows: LocalUser[] = list.map((u) =>
          apiUserToLocal(u as unknown as Record<string, unknown>),
        );
        try {
          await db.users.clear();
          if (localRows.length > 0) await db.users.bulkPut(localRows);
        } catch {
          // ignore
        }
        return {
          success: true,
          data: list.map((u) =>
            localToUser(apiUserToLocal(u as unknown as Record<string, unknown>)),
          ),
        };
      } catch {
        const users = await readLocalUsers();
        return { success: true, data: users };
      }
    },
  });
}

/** GET /api/users/:id – load user by id for edit. Offline: read from IndexedDB (no API call). */
export function useUserById(id: number | null) {
  return useQuery<User & { _typeField?: UserDetailField }, Error>({
    queryKey: ["user-by-id", id],
    queryFn: async () => {
      if (id == null) throw new Error("No user id");
      if (!isOnline()) {
        const local = await db.users.get(id);
        if (!local) throw new Error("User not found");
        const user = localToUser(local);
        const _typeField: UserDetailField = {
          name: "type",
          title: "Type",
          value: local.role,
          options: DEFAULT_TYPE_OPTIONS,
        };
        return { ...user, _typeField };
      }
      const res = await apiClient.get<UserDetailResponse>(`/users/${id}`);
      const fields: UserDetailField[] = Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      const get = (name: string): unknown =>
        fields.find((f) => f.name === name)?.value ?? undefined;
      const getField = (name: string): UserDetailField | undefined =>
        fields.find((f) => f.name === name);
      const idVal = get("id");
      const typeVal = get("type");
      const typeField = getField("type");
      const groupsVal = get("groups");
      const user: User & { _typeField?: UserDetailField } = {
        id: typeof idVal === "number" ? idVal : id,
        email: String(get("email") ?? ""),
        first_name: String(get("first_name") ?? ""),
        last_name: String(get("last_name") ?? ""),
        role: String(typeVal ?? ""),
        type: String(typeVal ?? ""),
        groups: normalizeUserGroupIds(groupsVal),
        _typeField: typeField,
      };
      return user;
    },
    enabled: id != null && id > 0,
  });
}

/** Form fields for create/edit. Offline: read from IndexedDB cache (no API call). */
export function useUserFormFields() {
  return useQuery<UserFormFieldsResponse, Error>({
    queryKey: USERS_CREATE_FIELDS_KEY,
    queryFn: async () => {
      if (!isOnline()) {
        const cached = await db.formOptions.get(USERS_FIELDS_CACHE_KEY);
        if (cached)
          return (cached.data as UserFormFieldsResponse) ?? { success: true, data: [] };
        return { success: true, data: [] };
      }
      try {
        const res = await apiClient.get<UserFormFieldsResponse>("/users/create");
        const data = res.data;
        await db.formOptions.put({
          key: USERS_FIELDS_CACHE_KEY,
          data,
          cachedAt: new Date().toISOString(),
        });
        return data;
      } catch {
        const cached = await db.formOptions.get(USERS_FIELDS_CACHE_KEY);
        if (cached)
          return (cached.data as UserFormFieldsResponse) ?? { success: true, data: [] };
        return { success: true, data: [] };
      }
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation<User, Error, CreateUserPayload>({
    mutationFn: async (payload) => {
      const typeVal = (payload.type || "").toLowerCase();
      if (isOnline()) {
        const res = await apiClient.post<UserListResponse | { data?: User }>("/users", {
          email: payload.email,
          first_name: payload.first_name,
          last_name: payload.last_name,
          type: typeVal,
          groups: payload.groups,
        });
        const raw = res.data as unknown;
        const body =
          raw && typeof raw === "object" && "data" in raw
            ? (raw as { data: unknown }).data
            : raw;
        const created =
          body && typeof body === "object" && body !== null && "id" in body
            ? (body as User)
            : null;
        if (created?.id != null) {
          await db.users.put(
            apiUserToLocal(created as unknown as Record<string, unknown>),
          );
        }
        await syncListFromIndexedDB(queryClient);
        return (
          created ??
          localToUser(
            apiUserToLocal({
              id: 0,
              email: payload.email,
              first_name: payload.first_name,
              last_name: payload.last_name,
              type: typeVal,
              role: typeVal,
              groups: payload.groups,
            }),
          )
        );
      }
      const tempId = -Date.now();
      const local: LocalUser = {
        id: tempId,
        email: payload.email,
        first_name: payload.first_name,
        last_name: payload.last_name,
        role: typeVal,
        type: typeVal,
        groups: payload.groups ?? [],
        _pendingCreate: true,
      };
      await db.users.put(local);
      await apiClient.enqueueMutation({
        entityType: "users",
        entityLocalId: tempId,
        operation: "create",
        payload: {
          email: payload.email,
          first_name: payload.first_name,
          last_name: payload.last_name,
          type: typeVal,
          groups: payload.groups ?? [],
        },
        endpoint: "/users",
      });
      await syncListFromIndexedDB(queryClient);
      return localToUser(local);
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: USERS_LIST_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation<User, Error, UpdateUserPayload>({
    mutationFn: async (payload) => {
      const typeVal = (payload.type || "").toLowerCase();
      if (isOnline()) {
        await apiClient.put(`/users/${payload.id}`, {
          id: payload.id,
          email: payload.email,
          first_name: payload.first_name,
          last_name: payload.last_name,
          type: typeVal,
          ...(payload.groups != null && { groups: payload.groups }),
        });
        const existing = await db.users.get(payload.id);
        if (existing) {
          await db.users.put({
            ...existing,
            email: payload.email,
            first_name: payload.first_name,
            last_name: payload.last_name,
            role: typeVal,
            type: typeVal,
            groups: payload.groups ?? existing.groups,
            _pendingUpdate: false,
          });
        }
        await syncListFromIndexedDB(queryClient);
        return {
          id: payload.id,
          email: payload.email,
          first_name: payload.first_name,
          last_name: payload.last_name,
          role: typeVal,
          type: typeVal,
          groups: payload.groups,
        } as User;
      }
      const existing = await db.users.get(payload.id);
      if (!existing) throw new Error("User not found");
      const updated: LocalUser = {
        ...existing,
        email: payload.email,
        first_name: payload.first_name,
        last_name: payload.last_name,
        role: typeVal,
        type: typeVal,
        groups: payload.groups ?? existing.groups,
        _pendingUpdate: true,
      };
      await db.users.put(updated);
      await apiClient.enqueueMutation({
        entityType: "users",
        operation: "update",
        payload: {
          id: payload.id,
          email: payload.email,
          first_name: payload.first_name,
          last_name: payload.last_name,
          type: typeVal,
          groups: payload.groups,
        },
        endpoint: `/users/${payload.id}`,
      });
      await syncListFromIndexedDB(queryClient);
      return localToUser(updated);
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: USERS_LIST_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}

export function useDeleteUsers() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, DeleteUsersPayload>({
    mutationFn: async (payload) => {
      if (isOnline()) {
        const serverIds = payload.users.filter((id) => id > 0);
        if (serverIds.length > 0) {
          await apiClient.post("/users/destroy", { users: serverIds });
        }
        for (const id of payload.users) {
          await db.users.delete(id);
        }
        await syncListFromIndexedDB(queryClient);
        return payload;
      }
      for (const id of payload.users) {
        if (id < 0) {
          await db.users.delete(id);
        } else {
          const u = await db.users.get(id);
          if (u) await db.users.put({ ...u, _pendingDelete: true });
        }
      }
      const serverIds = payload.users.filter((id) => id > 0);
      if (serverIds.length > 0) {
        await apiClient.enqueueMutation({
          entityType: "users",
          operation: "delete",
          payload: { users: serverIds },
          endpoint: "/users/destroy",
        });
      }
      await syncListFromIndexedDB(queryClient);
      return payload;
    },
    onSuccess: () => {
      if (isOnline()) queryClient.invalidateQueries({ queryKey: USERS_LIST_KEY });
    },
    onError: (error) => {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || error.message;
      if (msg) toast.error(msg);
    },
  });
}
