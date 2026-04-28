"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatHmsParts, parseHmsToParts } from "@/lib/time-utils";

export function DurationPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hms: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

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

  // Track trigger position on every frame so the popover follows scroll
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
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
    }
    setOpen(true);
  }

  const [h, m, s] = parseHmsToParts(value);
  const update = (nh: number, nm: number, ns: number) =>
    onChange(formatHmsParts(nh, nm, ns));

  const btnCls =
    "flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:bg-slate-200 transition-colors";
  const inputCls =
    "w-10 rounded-lg bg-slate-50 py-1.5 text-center text-sm font-bold text-slate-800 outline-none focus:bg-blue-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
  const labelCls =
    "text-center text-[10px] font-bold uppercase tracking-wider text-slate-400";
  const colonCls = "text-center text-base font-bold text-slate-300 leading-none";

  return (
    <div className="relative flex justify-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className="w-full bg-transparent text-center text-sm font-bold text-slate-800 outline-none hover:text-blue-600 transition-colors"
      >
        {value || "00:00:00"}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            className="fixed z-9999 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
            style={{ top: pos.top, left: pos.left }}
          >
            <div className="grid grid-cols-[2.5rem_0.75rem_2.5rem_0.75rem_2.5rem] items-center gap-y-1">
              {/* Up buttons */}
              <button
                type="button"
                onClick={() => update(h + 1, m, s)}
                className={btnCls}
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => update(h, m === 59 ? 59 : m + 1, s)}
                className={btnCls}
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => update(h, m, s === 59 ? 59 : s + 1)}
                className={btnCls}
              >
                <ChevronUp className="h-5 w-5" />
              </button>

              {/* Inputs */}
              <input
                type="number"
                min={0}
                max={99}
                value={String(h).padStart(2, "0")}
                onChange={(e) =>
                  update(Math.min(99, Math.max(0, parseInt(e.target.value) || 0)), m, s)
                }
                className={inputCls}
              />
              <span className={colonCls}>:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={String(m).padStart(2, "0")}
                onChange={(e) =>
                  update(h, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)), s)
                }
                className={inputCls}
              />
              <span className={colonCls}>:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={String(s).padStart(2, "0")}
                onChange={(e) =>
                  update(h, m, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))
                }
                className={inputCls}
              />

              {/* Down buttons */}
              <button
                type="button"
                onClick={() => update(Math.max(0, h - 1), m, s)}
                className={btnCls}
              >
                <ChevronDown className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => update(h, Math.max(0, m - 1), s)}
                className={btnCls}
              >
                <ChevronDown className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => update(h, m, Math.max(0, s - 1))}
                className={btnCls}
              >
                <ChevronDown className="h-5 w-5" />
              </button>

              {/* Labels */}
              <span className={labelCls}>h</span>
              <div />
              <span className={labelCls}>m</span>
              <div />
              <span className={labelCls}>s</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
