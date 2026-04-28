"use client";

import type { ProgressPhotoSlotProps } from "@/types/profiles";
import { ProfileImage } from "@/components/profile-image";
import { ImageIcon } from "lucide-react";

export function ProgressPhotoSlot({ item }: ProgressPhotoSlotProps) {
  const path = item?.file?.path ?? item?.path ?? item?.thumbnail_path;
  const date = item?.test_date
    ? new Date(item.test_date).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
      })
    : "—";
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <div className="aspect-square w-full overflow-hidden bg-slate-100">
        {path ? (
          <ProfileImage
            src={path}
            alt=""
            fill
            className="object-cover"
            fallback={
              <span className="flex h-full w-full items-center justify-center text-slate-400">
                <ImageIcon className="h-8 w-8" />
              </span>
            }
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <ImageIcon className="h-8 w-8" />
          </div>
        )}
      </div>
      <span className="px-2 py-1.5 text-center text-xs text-slate-500">{date}</span>
    </div>
  );
}
