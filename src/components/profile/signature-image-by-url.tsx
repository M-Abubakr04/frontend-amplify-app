"use client";

import { Loader2 } from "lucide-react";
import { useBlobImageUrl } from "@/hooks/use-blob-image-url";

export function SignatureImageByUrl({
  url,
  alt = "Signature",
  className,
}: {
  url: string | null;
  alt?: string;
  className?: string;
}) {
  const { blobUrl, isLoading } = useBlobImageUrl(url);
  if (!url) return null;
  if (isLoading) {
    return (
      <div
        className={`flex h-16 w-24 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 ${className ?? ""}`}
      >
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }
  if (!blobUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- blob/data URLs from auth fetch; next/image does not support object URLs
    <img
      src={blobUrl}
      alt={alt}
      className={
        className ?? "h-16 border border-slate-200 rounded-lg object-contain bg-white"
      }
    />
  );
}
