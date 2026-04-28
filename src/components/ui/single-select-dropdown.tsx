"use client";

import { useState, useRef, useEffect, useId } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import type { SingleSelectDropdownProps } from "@/types/components/single-select-dropdown";
import { cn } from "@/lib/utils";

export type { SingleSelectOption } from "@/types/components/single-select-dropdown";

export function SingleSelectDropdown({
  label,
  placeholder = "Select...",
  options,
  value,
  onChange,
  className,
  disabled = false,
  serverSearch = false,
  searchValue: controlledSearch,
  onSearchChange,
  searchPlaceholder = "Search...",
  loading = false,
  emptyMessage = "No results found",
}: SingleSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [internalSearch, setInternalSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const search = controlledSearch !== undefined ? controlledSearch : internalSearch;
  const setSearch = (q: string) => {
    if (onSearchChange) onSearchChange(q);
    else setInternalSearch(q);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        if (controlledSearch === undefined) setInternalSearch("");
        else onSearchChange?.("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [controlledSearch, onSearchChange]);

  const selectedOption =
    value != null ? options.find((o) => o.id === value) : undefined;

  const filteredOptions =
    serverSearch || !search
      ? options
      : options.filter((o) => o.title.toLowerCase().includes(search.toLowerCase()));

  const select = (id: string) => {
    if (value === id) {
      onChange(null);
    } else {
      onChange(id);
    }
    setOpen(false);
  };

  return (
    <div className={cn("space-y-1", className)} ref={containerRef}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        <div
          role="combobox"
          tabIndex={disabled ? -1 : 0}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-disabled={disabled}
          onClick={() => {
            if (!disabled) setOpen((p) => !p);
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen((p) => !p);
            }
          }}
          className={cn(
            "flex w-full min-h-10 items-center justify-between rounded-md border bg-white px-3 py-2 text-left text-sm transition focus:outline-none",
            disabled
              ? "cursor-not-allowed border-slate-200 opacity-60"
              : selectedOption
                ? "cursor-pointer border-blue-300 text-blue-700 hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                : "cursor-pointer border-slate-200 text-slate-900 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
          )}
        >
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              selectedOption ? "font-normal text-blue-700" : "text-slate-400",
            )}
          >
            {selectedOption ? selectedOption.title : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "ml-2 h-4 w-4 shrink-0 transition-transform",
              selectedOption ? "text-blue-600" : "text-slate-400",
              open && "rotate-180",
            )}
          />
        </div>

        {open && (
          <div
            id={listboxId}
            role="listbox"
            className="absolute z-50 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg"
          >
            <div className="border-b border-slate-100 p-2">
              <input
                type="text"
                placeholder={searchPlaceholder}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
            <div className="relative max-h-48 overflow-y-auto p-1">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="px-3 py-2 text-center text-xs text-slate-400">
                  {emptyMessage}
                </div>
              ) : (
                filteredOptions.map((o) => {
                  const isSelected = value === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => select(o.id)}
                      className={cn(
                        "flex w-full items-center rounded-sm px-3 py-2 text-left text-sm transition",
                        isSelected
                          ? "bg-blue-50 font-medium text-blue-700"
                          : "text-slate-800 hover:bg-slate-100",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{o.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
