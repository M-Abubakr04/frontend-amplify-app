import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
} from "axios";

import type { ApiClientOptions } from "@/types/api";
import { db, type PendingMutation } from "./db";

export type { ApiClientOptions };

const isBrowser = typeof window !== "undefined";

const envBaseUrl =
  typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_BASE_URL : undefined;

const resolvedBaseURL =
  envBaseUrl && envBaseUrl.trim().length > 0
    ? envBaseUrl
    : isBrowser
      ? window.location.origin
      : "http://localhost:3000";

const AUTH_TOKEN_KEY = "tm_accessToken";
const REFRESH_TOKEN_KEY = "tm_refreshToken";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return typeof window !== "undefined" && !!window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export class ApiClient {
  private readonly http: AxiosInstance;

  constructor(options: ApiClientOptions) {
    this.http = axios.create({
      baseURL: options.baseURL,
      withCredentials: true,
      timeout: 60_000, // 10s – fail fast when offline
    });

    this.http.interceptors.request.use((config) => {
      const token = getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Token refresh interceptor — retries the original request after obtaining a new token.
    // A queue handles concurrent requests that arrive while a refresh is in-flight.
    let isRefreshing = false;
    let failedQueue: Array<{
      resolve: (token: string) => void;
      reject: (err: unknown) => void;
    }> = [];

    const processQueue = (err: unknown, token: string | null) => {
      for (const entry of failedQueue) {
        if (err) entry.reject(err);
        else entry.resolve(token!);
      }
      failedQueue = [];
    };

    this.http.interceptors.response.use(
      (res) => res,
      async (error) => {
        const originalRequest = error.config;

        const is401 = error.response?.status === 401;
        const isRetry = originalRequest._retry === true;
        const isAuthRoute =
          originalRequest.url?.includes("/login") ||
          originalRequest.url?.includes("/refresh-token");

        if (!is401 || isRetry || isAuthRoute) {
          return Promise.reject(error);
        }

        // If a refresh is already running, queue this request until it resolves.
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return this.http(originalRequest);
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        // GET /refresh-token — sends the expired Bearer token; server returns a new one.
        const expiredToken = getAuthToken();
        const refreshUrl = `${resolvedBaseURL.replace(/\/$/, "")}/refresh-token`;

        try {
          const refreshRes = await axios.get<{
            data?: { accessToken?: string };
            accessToken?: string;
          }>(refreshUrl, {
            headers: { Authorization: `Bearer ${expiredToken}` },
          });

          const newAccessToken =
            refreshRes.data?.data?.accessToken ?? refreshRes.data?.accessToken ?? "";

          if (!newAccessToken) throw new Error("No access token in refresh response");

          if (isBrowser) {
            localStorage.setItem(AUTH_TOKEN_KEY, newAccessToken);
          }

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          processQueue(null, newAccessToken);
          return this.http(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          if (isBrowser) {
            localStorage.removeItem(AUTH_TOKEN_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
            window.location.href = "/";
          }
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      },
    );
  }

  /**
   * Direct POST helper for non-queued operations such as authentication.
   */
  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.http.post<T>(url, data, config);
  }

  /**
   * Direct GET that always hits the network.
   * Use this primarily for initial/full sync endpoints.
   */
  async get<T = unknown>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.http.get<T>(url, config);
  }

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.http.put<T>(url, data, config);
  }

  async patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.http.patch<T>(url, data, config);
  }

  async delete<T = unknown>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.http.delete<T>(url, config);
  }

  /**
   * Queue a mutation for sync.
   * The UI should already be updated from Dexie before calling this.
   */
  async enqueueMutation(
    mutation: Omit<PendingMutation, "id" | "createdAt">,
  ): Promise<number> {
    const createdAt = new Date().toISOString();
    const key = await db.pendingMutations.add({ ...mutation, createdAt });
    const id = Number(key);

    if (isBrowser && navigator.onLine) {
      void this.processPendingMutations();
    }

    return id;
  }

  /**
   * Resolve any negative file ids in a profile create payload (pic, parq_signature, parq values).
   */
  private async resolveProfilePayloadFileIds(
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const out = { ...payload };

    const resolveId = async (v: unknown): Promise<number | undefined> => {
      if (v != null && typeof v === "object" && "id" in v) {
        const id = (v as { id: number }).id;
        if (typeof id === "number" && id < 0) {
          return await this.resolveOfflineFileId(id);
        }
        return id;
      }
      return undefined;
    };

    if (out.pic != null && typeof out.pic === "object") {
      const resolved = await resolveId(out.pic);
      if (resolved != null) {
        out.pic = { ...(out.pic as object), id: resolved };
      }
    }
    if (out.parq_signature != null && typeof out.parq_signature === "object") {
      const resolved = await resolveId(out.parq_signature);
      if (resolved != null) {
        out.parq_signature = { ...(out.parq_signature as object), id: resolved };
      }
    }
    if (Array.isArray(out.parq)) {
      out.parq = await Promise.all(
        (out.parq as unknown[]).map(async (item) => {
          if (item != null && typeof item === "object" && "value" in item) {
            const val = (item as { value: unknown }).value;
            const resolved = await resolveId(val);
            if (resolved != null && val != null && typeof val === "object") {
              return { ...item, value: { ...(val as object), id: resolved } };
            }
          }
          return item;
        }),
      );
    }

    return out;
  }

  /**
   * Resolve offline file_id: upload blob to /upload-file and return real id.
   */
  private async resolveOfflineFileId(fileId: number): Promise<number> {
    if (fileId >= 0) return fileId;
    const localId = -fileId;
    const entry = await db.offlineFiles.get(localId);
    if (!entry?.blob) throw new Error("Offline file not found");
    const formData = new FormData();
    formData.append("file", entry.blob, entry.fileName);
    const res = await this.post<{ data?: { id?: number } }>("/upload-file", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const id = res.data?.data?.id;
    if (id == null) throw new Error("Upload did not return file id");
    return id;
  }

  /**
   * Process all pending mutations.
   * Groups: upload offline files first, then create/update/destroy; update db.groups on success.
   */
  async processPendingMutations(): Promise<void> {
    if (!isBrowser) return;
    if (!navigator.onLine) return;

    const mutations = await db.pendingMutations.orderBy("createdAt").toArray();

    for (const mutation of mutations) {
      const endpoint = mutation.endpoint ?? `/api/${mutation.entityType}`;
      const isDestroy = String(endpoint).includes("destroy");

      try {
        if (mutation.entityType === "groups") {
          if (isDestroy) {
            const payload = mutation.payload as { groups?: number[] };
            await this.http.post(endpoint, payload);
            if (payload?.groups?.length) {
              for (const id of payload.groups) {
                await db.groups.delete(id);
              }
            }
          } else if (mutation.operation === "create") {
            const payload = { ...(mutation.payload as Record<string, unknown>) };
            const fileId = payload.file_id as number | undefined;
            if (typeof fileId === "number" && fileId < 0) {
              payload.file_id = await this.resolveOfflineFileId(fileId);
            }
            const response = await this.http.post(endpoint, payload);
            const tempId = mutation.entityLocalId;
            if (typeof tempId === "number" && tempId < 0) {
              await db.groups.delete(tempId);
            }
            const raw = response.data as unknown;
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
            if (created && created.id != null) {
              await db.groups.put({
                id: created.id,
                name: created.name ?? "",
                description: created.description ?? null,
                primary_color: created.primary_color ?? null,
                supervisor: Array.isArray(created.supervisor) ? created.supervisor : [],
                total_staff: created.total_staff ?? 0,
                total_profiles: created.total_profiles ?? 0,
              });
            }
          } else if (mutation.operation === "update") {
            const payload = { ...(mutation.payload as Record<string, unknown>) };
            const fileId = payload.file_id as number | undefined;
            if (typeof fileId === "number" && fileId < 0) {
              payload.file_id = await this.resolveOfflineFileId(fileId);
            }
            await this.http.put(endpoint, payload);
            const id = payload.id as number;
            if (id != null) {
              const g = await db.groups.get(id);
              if (g) {
                await db.groups.put({ ...g, _pendingUpdate: false });
              }
            }
          }
        } else if (mutation.entityType === "users") {
          if (isDestroy) {
            const payload = mutation.payload as { users?: number[] };
            await this.http.post(endpoint, payload);
            if (payload?.users?.length) {
              for (const id of payload.users) {
                await db.users.delete(id);
              }
            }
          } else if (mutation.operation === "create") {
            const response = await this.http.post(endpoint, mutation.payload);
            const tempId = mutation.entityLocalId;
            if (typeof tempId === "number" && tempId < 0) {
              await db.users.delete(tempId);
            }
            const raw = response.data as unknown;
            const body =
              raw && typeof raw === "object" && "data" in raw
                ? (raw as { data: unknown }).data
                : raw;
            const created =
              body && typeof body === "object" && body !== null && "id" in body
                ? (body as {
                    id: number;
                    email?: string;
                    first_name?: string;
                    last_name?: string;
                    role?: string;
                    type?: string;
                    groups?: number[];
                  })
                : null;
            if (created && created.id != null) {
              await db.users.put({
                id: created.id,
                email: created.email ?? "",
                first_name: created.first_name ?? "",
                last_name: created.last_name ?? "",
                role: created.role ?? created.type ?? "",
                type: created.type ?? created.role ?? "",
                groups: Array.isArray(created.groups) ? created.groups : [],
              });
            }
          } else if (mutation.operation === "update") {
            await this.http.put(endpoint, mutation.payload);
            const payload = mutation.payload as { id?: number };
            const id = payload?.id;
            if (id != null) {
              const u = await db.users.get(id);
              if (u) {
                await db.users.put({ ...u, _pendingUpdate: false });
              }
            }
          }
        } else if (mutation.entityType === "profiles") {
          if (mutation.operation === "create") {
            const payload = await this.resolveProfilePayloadFileIds(
              mutation.payload as Record<string, unknown>,
            );
            await this.http.post(endpoint, payload);
          }
        } else {
          if (mutation.operation === "delete") {
            await this.http.delete(endpoint, { data: mutation.payload });
          } else if (mutation.operation === "create") {
            await this.http.post(endpoint, mutation.payload);
          } else if (mutation.operation === "update") {
            await this.http.put(endpoint, mutation.payload);
          }
        }

        await db.pendingMutations.delete(mutation.id!);
      } catch {
        break;
      }
    }
  }
}

// Singleton client – baseURL can be configured via NEXT_PUBLIC_API_BASE_URL.
export const apiClient = new ApiClient({
  baseURL: resolvedBaseURL,
});
