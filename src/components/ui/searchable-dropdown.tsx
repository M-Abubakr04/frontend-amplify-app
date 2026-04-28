"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Filter, Search } from "lucide-react";
import { cn } from "@/lib/utils";

import type { SearchableDropdownProps } from "@/types/components/searchable-dropdown";

export type {
  SearchableDropdownOption,
  SearchableDropdownProps,
} from "@/types/components/searchable-dropdown";

export function SearchableDropdown({
  options,
  value,
  onChange,
  placeholder = "All",
  title,
  align = "left",
  className,
}: SearchableDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (triggerRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      setSearch("");
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  const filtered = search
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  const selected = options.find((o) => o.id === value) ?? null;
  const dropdownTitle = title ?? placeholder;

  return (
    <div ref={triggerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={cn(
          "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200",
          selected
            ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
            : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100",
        )}
      >
        <Filter className="h-4 w-4 shrink-0" />
        <span className="max-w-35 truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Filter by ${dropdownTitle}`}
          className={cn(
            "absolute top-full z-50 mt-2 min-w-55 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {/* Header */}
          <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Filter by {dropdownTitle}
            </p>
          </div>

          {/* Search */}
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {/* Options */}
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-slate-400">No results</p>
            ) : (
              filtered.map((o) => {
                const isSelected = value === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      onChange(isSelected ? null : o.id);
                      setOpen(false);
                      setSearch("");
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors",
                        isSelected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white",
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate font-medium text-slate-700">
                      {o.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Clear */}
          {selected && (
            <div className="border-t border-slate-100 px-2 py-2">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                  setSearch("");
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
