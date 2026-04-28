"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { formatHmsParts, parseHmsToParts } from "@/lib/time-utils";

import type { TimeInputProps } from "@/types/components/time-input";

export type { TimeInputProps } from "@/types/components/time-input";

export function TimeInput({ value, onChange, placeholder, hasError }: TimeInputProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [hh, mm, ss] = parseHmsToParts(value);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))
        return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let rafId: number;
    function update() {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setPos({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
      }
      rafId = requestAnimationFrame(update);
    }
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  function handleOpen() {
    if (open) {
      setOpen(false);
      return;
    }
    if (!value || value === "") onChange(formatHmsParts(0, 0, 0));
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
    }
    setOpen(true);
  }

  const adjust = (unit: "h" | "m" | "s", delta: number) => {
    if (unit === "h") {
      onChange(formatHmsParts(Math.max(0, Math.min(99, hh + delta)), mm, ss));
    } else if (unit === "m") {
      onChange(formatHmsParts(hh, (mm + delta + 60) % 60, ss));
    } else {
      onChange(formatHmsParts(hh, mm, (ss + delta + 60) % 60));
    }
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className={cn(
          "w-full rounded-lg border bg-white px-3 py-2.5 text-left text-sm outline-none transition-colors",
          value ? "font-medium text-slate-800" : "text-slate-400",
          hasError
            ? "border-rose-300 ring-2 ring-rose-400/20"
            : open
              ? "border-blue-500 ring-2 ring-blue-500/20"
              : "border-slate-200 hover:border-slate-300",
        )}
      >
        {value || placeholder}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-9999 -translate-x-1/2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
          >
            <div className="flex items-center px-4 py-3">
              {(
                [
                  { unit: "h" as const, val: hh },
                  { unit: "m" as const, val: mm },
                  { unit: "s" as const, val: ss },
                ] as const
              ).map((col, i) => (
                <>
                  {i > 0 && (
                    <span
                      key={`sep-${i}`}
                      className="px-1 text-lg font-bold text-slate-300"
                    >
                      :
                    </span>
                  )}
                  <div key={col.unit} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => adjust(col.unit, 1)}
                      className="rounded-lg p-1.5 transition-colors hover:bg-slate-100"
                    >
                      <ChevronUp className="h-4 w-4 text-slate-500" />
                    </button>
                    <span className="w-9 select-none text-center text-base font-semibold tabular-nums text-slate-800">
                      {pad(col.val)}
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => adjust(col.unit, -1)}
                      className="rounded-lg p-1.5 transition-colors hover:bg-slate-100"
                    >
                      <ChevronDown className="h-4 w-4 text-slate-500" />
                    </button>
                  </div>
                </>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
