"use client";

import { useState, useRef, useEffect, useId, useLayoutEffect } from "react";
import { ChevronDown, X } from "lucide-react";

import type { MultiSelectDropdownProps } from "@/types/components/multi-select-dropdown";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export type { MultiSelectOption } from "@/types/components/multi-select-dropdown";

export function MultiSelectDropdown({
  label,
  placeholder = "Select...",
  options,
  selected,
  onChange,
  className,
  disabled = false,
  maxVisibleSelected,
  isForm = false,
  preferViewportPlacement = false,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const comboboxRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const isMobile = useIsMobile();

  /** Position panel above/below trigger using inline styles (no setState — satisfies react-hooks/set-state-in-effect). */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const combo = comboboxRef.current;
    if (!panel || !combo || !open) return;

    if (!preferViewportPlacement || !isMobile) {
      panel.style.top = "";
      panel.style.bottom = "";
      panel.style.marginTop = "";
      panel.style.marginBottom = "";
      return;
    }

    const rect = combo.getBoundingClientRect();
    const margin = 12;
    const estimatedPanel = Math.min(window.innerHeight * 0.5, 280);
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const above = spaceBelow < estimatedPanel && spaceAbove > spaceBelow;

    if (above) {
      panel.style.bottom = "calc(100% + 4px)";
      panel.style.top = "auto";
      panel.style.marginBottom = "";
      panel.style.marginTop = "";
    } else {
      panel.style.top = "calc(100% + 4px)";
      panel.style.bottom = "auto";
      panel.style.marginTop = "";
      panel.style.marginBottom = "";
    }
  }, [open, preferViewportPlacement, isMobile]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOptions = options.filter((o) => selected.includes(o.id));
  const visibleSelectedOptions =
    typeof maxVisibleSelected === "number"
      ? selectedOptions.slice(0, Math.max(0, maxVisibleSelected))
      : selectedOptions;
  const hiddenSelectedCount = Math.max(
    0,
    selectedOptions.length - visibleSelectedOptions.length,
  );
  const filteredOptions = search
    ? options.filter((o) => o.title.toLowerCase().includes(search.toLowerCase()))
    : options;

  const toggle = (id: number) => {
    let updated: number[] = [...selected];

    if (selected.includes(id)) {
      // Removing an ID
      updated = updated.filter((x) => x !== id);

      // Form-specific logic
      if (isForm && id === 2 && selected.includes(1)) {
        toast.error("Profile Info is required when Create Profile is selected.");
        return;
      }
    } else {
      // Adding an ID
      updated.push(id);

      // Form-specific logic: auto-add Profile Info if Create Profile added
      if (isForm && id === 1 && !updated.includes(2)) {
        updated.push(2);
      }
    }

    onChange(updated);
  };

  const remove = (id: number) => {
    // Form rule protection
    if (isForm && id === 2 && selected.includes(1)) {
      toast.error("Profile Info is required when Create Profile is selected.");
      return;
    }

    const updated = selected.filter((x) => x !== id);

    onChange(updated);
  };

  return (
    <div className={cn("space-y-1", className)} ref={containerRef}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <div className="relative">
        <div
          ref={comboboxRef}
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
            "flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm transition focus:outline-none",
            disabled
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
          )}
        >
          <div className="flex flex-1 flex-wrap gap-1 overflow-hidden">
            {selectedOptions.length === 0 ? (
              <span className="text-slate-400">{placeholder}</span>
            ) : (
              <>
                {visibleSelectedOptions.map((o) => (
                  <span
                    key={o.id}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
                  >
                    {o.title}
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!disabled) remove(o.id);
                      }}
                      className="ml-0.5 rounded-sm text-blue-500 hover:text-blue-800 disabled:pointer-events-none"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {hiddenSelectedCount > 0 && (
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-300/60">
                    +{hiddenSelectedCount}
                  </span>
                )}
              </>
            )}
          </div>
          <ChevronDown
            className={cn(
              "ml-2 h-4 w-4 shrink-0 text-slate-400 transition-transform",
              open && "rotate-180",
            )}
          />
        </div>

        {open && (
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            className={cn(
              "absolute left-0 right-0 w-full rounded-lg border border-slate-200 bg-white shadow-lg",
              preferViewportPlacement && isMobile
                ? "z-200 flex max-h-[min(55vh,22rem)] flex-col overflow-hidden overscroll-contain"
                : "top-full z-50 mt-1",
            )}
          >
            <div className="shrink-0 border-b border-slate-100 p-2">
              <input
                type="text"
                placeholder="Search..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
            <div
              className={cn(
                "min-h-0 overflow-y-auto overscroll-y-contain p-1 [-webkit-overflow-scrolling:touch]",
                preferViewportPlacement && isMobile ? "flex-1 max-h-none" : "max-h-48",
              )}
            >
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-2 text-center text-xs text-slate-400">
                  No results found
                </div>
              ) : (
                filteredOptions.map((o) => {
                  const isSelected = selected.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => toggle(o.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition",
                        isSelected
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                          isSelected
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300",
                        )}
                      >
                        {isSelected && (
                          <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                            <path
                              d="M2.5 6L5 8.5L9.5 3.5"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                      {o.title}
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
