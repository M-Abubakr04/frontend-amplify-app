"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

export function AssessmentImageTooltip({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-flex">
      <button
        type="button"
        className="flex items-center justify-center rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600"
        aria-label="View image"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <ImageIcon className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="max-h-48 w-auto max-w-xs object-contain"
          />
        </div>
      )}
    </div>
  );
}
