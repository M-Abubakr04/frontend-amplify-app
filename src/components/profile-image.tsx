"use client";

import { useEffect, useState } from "react";

import type { ProfileImageProps } from "@/types/components/profile-image";
import { apiClient } from "@/lib/api-client";

export function ProfileImage({
  src,
  alt,
  fill,
  className,
  fallback,
}: ProfileImageProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!src) {
      queueMicrotask(() => setUrl(null));
      return;
    }

    // If it's already a data URL or blob, use it directly
    if (src.startsWith("data:") || src.startsWith("blob:")) {
      queueMicrotask(() => setUrl(src));
      return;
    }

    let isMounted = true;
    let blobUrl: string | null = null;

    const fetchImage = async () => {
      try {
        // Clean the URL: remove leading slash if it exists to ensure it's relative to baseURL
        const cleanSrc = src.startsWith("/") ? src.substring(1) : src;

        // Fetch the image as a blob using the authenticated apiClient
        const response = await apiClient.get(cleanSrc, {
          responseType: "blob",
        });

        if (isMounted) {
          blobUrl = URL.createObjectURL(response.data as Blob);
          setUrl(blobUrl);
          setError(false);
        }
      } catch {
        if (isMounted) {
          setError(true);
        }
      }
    };

    fetchImage();

    return () => {
      isMounted = false;
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [src]);

  if (!src || error || !url) {
    return <>{fallback}</>;
  }

  return (
    <div className={`relative ${fill ? "h-full w-full" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- dynamic blob/auth URLs */}
      <img
        src={url}
        alt={alt}
        className={`${className} ${fill ? "absolute inset-0 h-full w-full object-cover" : ""}`}
      />
    </div>
  );
}
