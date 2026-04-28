"use client";

import { useState, useEffect, useRef } from "react";
import { apiClient } from "@/lib/api-client";

/**
 * Resolve an image URL to a displayable form. For API storage URLs we fetch as blob
 * and create an object URL so the image loads with auth (same as old web-app getImg).
 * For data: and blob: URLs return as-is.
 */
export function useBlobImageUrl(url: string | null | undefined) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!url || url === "") {
      queueMicrotask(() => {
        setBlobUrl(null);
        setIsLoading(false);
      });
      return;
    }

    if (url.startsWith("data:") || url.startsWith("blob:")) {
      queueMicrotask(() => {
        setBlobUrl(url);
        setIsLoading(false);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      setIsLoading(true);
      setBlobUrl(null);
    });

    apiClient
      .get(url, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }
        const blob = res.data as Blob;
        const objectUrl = URL.createObjectURL(blob);
        objectUrlRef.current = objectUrl;
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(url);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [url]);

  return { blobUrl: blobUrl ?? url ?? null, isLoading };
}
