"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Filter } from "lucide-react";

import type {
  FilterDropdownProps,
  SortIndicatorProps,
} from "@/types/components/filter-dropdown";

export type {
  FilterDropdownProps,
  SortIndicatorProps,
} from "@/types/components/filter-dropdown";

// ─── FilterDropdown ──────────────────────────────────────────────────────────

export function FilterDropdown({
  portalId,
  label,
  options,
  selected,
  onChange,
  exclusiveAllOptionId,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (wrapperRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const toggle = (id: number) => {
    let next: number[];
    if (exclusiveAllOptionId != null && id === exclusiveAllOptionId) {
      next = selected.includes(exclusiveAllOptionId)
        ? selected.filter((x) => x !== exclusiveAllOptionId)
        : [exclusiveAllOptionId];
    } else if (exclusiveAllOptionId != null) {
      const withoutAll = selected.filter((x) => x !== exclusiveAllOptionId);
      next = withoutAll.includes(id)
        ? withoutAll.filter((x) => x !== id)
        : [...withoutAll, id];
    } else {
      next = selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id];
    }
    onChange(next);
  };

  const hasSelection = selected.length > 0;

  return (
    <div
      ref={wrapperRef}
      id={portalId}
      style={{ maxWidth: "160px" }}
      className="relative"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
          hasSelection
            ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
            : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
        }`}
      >
        <Filter className="h-4 w-4 shrink-0" />
        <span className="truncate min-w-0 flex-1">
          {hasSelection ? `${label} (${selected.length})` : label}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 min-w-55 max-w-75 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
          <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Filter by {label.toLowerCase()}
            </p>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {options.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-slate-400">
                No options available
              </p>
            ) : (
              options.map((opt) => {
                const isSelected = selected.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggle(opt.id)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        isSelected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {isSelected ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span className="truncate font-medium text-slate-700">
                      {opt.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>
          {hasSelection && (
            <div className="border-t border-slate-100 px-2 py-2">
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setOpen(false);
                }}
                className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── SortIndicator ───────────────────────────────────────────────────────────

export function SortIndicator({ field, sort, sortBy }: SortIndicatorProps) {
  if (sort !== field) return null;
  return sortBy === "asc" ? (
    <ChevronUp className="h-4 w-4 text-blue-500" />
  ) : (
    <ChevronDown className="h-4 w-4 text-blue-500" />
  );
}
