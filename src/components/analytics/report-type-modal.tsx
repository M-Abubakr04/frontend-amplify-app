"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, BarChart2, ChevronRight, Loader2 } from "lucide-react";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useAnalyticsReportTypes } from "@/hooks/use-analytics";
import type { ReportTypeModalProps } from "@/types/analytics";

export function ReportTypeModal({ open, onOpenChange }: ReportTypeModalProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { data, isLoading } = useAnalyticsReportTypes();

  const types = (data?.data ?? []).filter(
    (t) =>
      !search ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase()),
  );

  function handleSelect(typeId: number) {
    onOpenChange(false);
    router.push(`/analytics/new-report/${typeId}`);
  }

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="sm:max-w-2xl">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <BarChart2 className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Choose Report Type</ResponsiveModalTitle>
        </ResponsiveModalHeader>

        {/* Search */}
        <div className="px-6 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search report types..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              autoFocus
            />
          </div>
        </div>

        {/* List */}
        <div className="max-h-[420px] overflow-y-auto px-6 pb-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            </div>
          ) : types.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No report types found.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {types.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => handleSelect(type.id)}
                  className="group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:text-blue-600"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-600">
                      {type.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{type.category}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-blue-500" />
                </button>
              ))}
            </div>
          )}
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
