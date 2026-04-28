"use client";

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, Search, X, ChevronDown as DropdownIcon } from "lucide-react";
import type { MetricsInputProps } from "@/types/programs";

export function ProgramMetricsInput({
  metrics,
  selected,
  onChange,
  error,
}: MetricsInputProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedMetrics = metrics.filter((m) => selected.includes(m.metric_id));
  const available = metrics.filter(
    (m) =>
      !selected.includes(m.metric_id) &&
      (!search || m.metric.toLowerCase().includes(search.toLowerCase())),
  );

  const toggle = (id: number) => {
    onChange(
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
    );
  };

  return (
    <div>
      <Popover
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setSearch("");
        }}
      >
        <PopoverTrigger asChild>
          <div
            role="button"
            tabIndex={0}
            className={`flex min-h-10 w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-lg border bg-white px-3 py-2 transition ${
              open
                ? "border-blue-500 ring-2 ring-blue-500/20"
                : error
                  ? "border-rose-300"
                  : "border-slate-200 hover:border-slate-300"
            }`}
          >
            {selectedMetrics.map((m) => (
              <span
                key={m.metric_id}
                className="flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
              >
                {m.metric}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(m.metric_id);
                  }}
                  className="rounded-sm text-blue-500 hover:text-blue-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <span className="flex-1 text-sm text-slate-400">
              {selectedMetrics.length === 0 ? "Select metrics..." : ""}
            </span>
            <DropdownIcon
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="overflow-hidden p-0"
          style={{ width: "var(--radix-popover-trigger-width)" }}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search metrics..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
          <div
            className="max-h-52 overflow-y-auto p-1"
            onWheel={(e) => e.stopPropagation()}
          >
            {available.length === 0 && selectedMetrics.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-slate-400">
                {search ? "No metrics found" : "No metrics available"}
              </p>
            ) : (
              <>
                {available.map((m) => (
                  <button
                    key={m.metric_id}
                    type="button"
                    onClick={() => toggle(m.metric_id)}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition hover:bg-slate-50"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 bg-white transition" />
                    <span className="font-medium text-slate-700">{m.metric}</span>
                  </button>
                ))}
                {selectedMetrics.length > 0 && (
                  <>
                    {available.length > 0 && (
                      <div className="my-1 border-t border-slate-100" />
                    )}
                    {selectedMetrics
                      .filter(
                        (m) =>
                          !search ||
                          m.metric.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((m) => (
                        <button
                          key={m.metric_id}
                          type="button"
                          onClick={() => toggle(m.metric_id)}
                          className="flex w-full items-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-left text-sm text-blue-700 transition hover:bg-blue-100"
                        >
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-blue-600 bg-blue-600 text-white transition">
                            <Check className="h-3 w-3" />
                          </span>
                          <span className="font-medium">{m.metric}</span>
                        </button>
                      ))}
                  </>
                )}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}
