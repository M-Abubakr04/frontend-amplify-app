"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { OnlineStatusProvider } from "@/lib/online-status";

function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore registration errors; PWA features just won't be available.
    });
  }, []);

  return null;
}

const REFRESH_INTERVAL_MS =
  typeof process !== "undefined" &&
  typeof process.env.NEXT_PUBLIC_QUERY_REFETCH_INTERVAL_MS === "string"
    ? Number(process.env.NEXT_PUBLIC_QUERY_REFETCH_INTERVAL_MS) || 60_000
    : 60_000;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchInterval: REFRESH_INTERVAL_MS,
      // Run when offline so we can serve from IndexedDB inside queryFn.
      networkMode: "always",
    },
    mutations: {
      // Run when offline so mutationFn can write to IndexedDB and enqueue.
      networkMode: "always",
    },
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <OnlineStatusProvider>
      <ServiceWorkerRegistrar />
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="top-right" richColors closeButton theme="light" />
      </QueryClientProvider>
    </OnlineStatusProvider>
  );
}
