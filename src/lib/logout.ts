import { toast } from "sonner";

import { db } from "./db";

const AUTH_TOKEN_KEY = "tm_accessToken";
const REFRESH_TOKEN_KEY = "tm_refreshToken";

/**
 * Clear auth token, IndexedDB, and Cache Storage. Call this on logout.
 * The caller should also clear React Query cache and redirect.
 */
export async function clearAllOnLogout(): Promise<void> {
  if (typeof window === "undefined") return;

  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.sessionStorage.clear();

  try {
    await db.delete();
  } catch {
    toast.error("Failed to clear local data");
  }

  if ("caches" in window) {
    try {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    } catch {
      // Non-fatal; logout continues
    }
  }
}
