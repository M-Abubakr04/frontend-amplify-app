"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { OnlineStatusContextValue } from "@/types/components/common";
import { apiClient } from "./api-client";
import { db } from "./db";

const OnlineStatusContext = createContext<OnlineStatusContextValue | undefined>(
  undefined,
);

export function OnlineStatusProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [pic, setPic] = useState<number>(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = async () => {
      setOnline(true);
      setSyncing(true);
      try {
        await apiClient.processPendingMutations();
        try {
          await db.apiCache.clear();
        } catch {
          /* ignore */
        }
      } finally {
        setSyncing(false);
      }
    };

    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    void apiClient.processPendingMutations();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <OnlineStatusContext.Provider value={{ online, syncing, pic, setPic }}>
      {children}
    </OnlineStatusContext.Provider>
  );
}

export function useOnlineStatus() {
  const context = useContext(OnlineStatusContext);
  if (!context) {
    throw new Error("useOnlineStatus must be used within an OnlineStatusProvider");
  }

  return context;
}
