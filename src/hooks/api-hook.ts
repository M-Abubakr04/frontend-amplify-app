"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { toast } from "sonner";

import type { AxiosError, UseApiFetchConfig, UseApiMutationConfig } from "@/types/api";
import { apiClient } from "@/lib/api-client";
import { db } from "@/lib/db";

/**
 * Extract a user-facing error message from an API/axios error.
 */
export function extractErrorMessage(error: unknown): string | null {
  if (!error) return null;

  const err = error as AxiosError;

  if (err?.response?.data?.result?.response?.message) {
    return err.response.data.result.response.message;
  }
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.response?.data?.result?.message) {
    return err.response.data.result.message;
  }
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (err?.message) {
    return err.message;
  }

  const status = err?.response?.status;
  if (status) {
    switch (status) {
      case 400:
        return "Bad request. Please check your input.";
      case 401:
        return "Authentication failed. Please log in again.";
      case 403:
        return "You do not have permission to perform this action.";
      case 404:
        return "The requested resource was not found.";
      case 422:
        return "Validation error. Please check your input.";
      case 500:
        return "Internal server error. Please try again later.";
      default:
        return `Request failed with status ${status}`;
    }
  }

  return "An unexpected error occurred. Please try again.";
}

export type { UseApiFetchConfig, UseApiMutationConfig };

/**
 * Build a stable cache key string from a query key array.
 */
export function buildCacheKey(queryKey: unknown[]): string {
  return JSON.stringify(queryKey);
}

/**
 * Fetch data with TanStack Query. Uses apiClient (axios). Good for GET endpoints.
 *
 * Offline-first behaviour:
 * - On success, caches the response in IndexedDB.
 * - When the network request fails and the device is offline, returns the cached response.
 */
export function useApiFetch<T>(
  config: UseApiFetchConfig<T>,
  queryOptions: Partial<UseQueryOptions<T, Error>> = {},
) {
  const { key, url, params, enabled = true } = config;
  const queryKey = Array.isArray(key) ? [...key, params] : [key, params];

  return useQuery<T, Error>({
    queryKey,
    queryFn: async () => {
      const cacheKey = buildCacheKey(queryKey);
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      // When offline, serve from cache immediately if available
      if (isOffline) {
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as T;
      }

      try {
        const res = await apiClient.get<T>(url, { params });
        // Cache the successful response in IndexedDB
        try {
          await db.apiCache.put({
            key: cacheKey,
            url,
            data: res.data,
            cachedAt: new Date().toISOString(),
          });
        } catch {
          // Silently ignore cache write errors
        }
        return res.data;
      } catch (error) {
        // Network failed — try to serve from IndexedDB cache
        const cached = await db.apiCache.get(cacheKey);
        if (cached) return cached.data as T;
        throw error;
      }
    },
    enabled,
    ...queryOptions,
  });
}

/**
 * Mutations (POST/PUT/PATCH/DELETE) with optional cache invalidation and toasts.
 */
export function useApiMutation<T, TVariables = unknown>(
  config: UseApiMutationConfig<T, TVariables>,
  mutationOptions: Partial<UseMutationOptions<T, Error, TVariables>> = {},
) {
  const queryClient = useQueryClient();
  const { showSuccessToast = true, showErrorToast = true } = config;

  const finalOnSuccess = (
    data: T,
    variables: TVariables,
    context: unknown,
    ...rest: unknown[]
  ) => {
    if (config.invalidateKeys) {
      const keys =
        typeof config.invalidateKeys === "function"
          ? config.invalidateKeys(variables)
          : Array.isArray(config.invalidateKeys)
            ? config.invalidateKeys
            : [config.invalidateKeys];
      keys.forEach((key) => {
        queryClient.invalidateQueries({
          queryKey: [key],
          refetchType: "all",
        });
      });
    }

    const message = (data as { message?: string })?.message;
    if (message && showSuccessToast) {
      toast.success(message);
    }
    (mutationOptions.onSuccess as typeof finalOnSuccess | undefined)?.(
      data,
      variables,
      context,
      ...rest,
    );
  };

  const finalOnError = (
    error: Error,
    variables: TVariables,
    context: unknown,
    ...rest: unknown[]
  ) => {
    const message = extractErrorMessage(error);
    if (message && showErrorToast) {
      toast.error(message);
    }
    (mutationOptions.onError as typeof finalOnError | undefined)?.(
      error,
      variables,
      context,
      ...rest,
    );
  };

  const methodToOperation = (m: string): "create" | "update" | "delete" => {
    if (m === "POST") return "create";
    if (m === "DELETE") return "delete";
    return "update"; // PUT, PATCH
  };

  const defaultMutationFn = async (variables: TVariables) => {
    const url = config.dynamicUrl ? config.dynamicUrl(variables) : config.url;
    const payload = config.transformData ? config.transformData(variables) : variables;

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    // If offline, queue the mutation for later sync
    if (isOffline) {
      await apiClient.enqueueMutation({
        entityType: url,
        operation: methodToOperation(config.method),
        payload,
        endpoint: url,
      });
      toast.info("You are offline. Changes will be synced when you reconnect.");
      return payload as T;
    }

    switch (config.method) {
      case "POST": {
        const res = await apiClient.post<T>(url, payload);
        return res.data;
      }
      case "PUT": {
        const res = await apiClient.put<T>(url, payload);
        return res.data;
      }
      case "PATCH": {
        const res = await apiClient.patch<T>(url, payload);
        return res.data;
      }
      case "DELETE": {
        const res = await apiClient.delete<T>(url);
        return res.data;
      }
      default: {
        const _: never = config.method;
        throw new Error(`Unsupported method: ${_}`);
      }
    }
  };

  return useMutation<T, Error, TVariables>({
    ...mutationOptions,
    mutationFn: config.mutationFn ?? defaultMutationFn,
    onSuccess: finalOnSuccess,
    onError: finalOnError,
  });
}
