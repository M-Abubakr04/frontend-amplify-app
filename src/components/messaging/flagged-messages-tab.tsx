"use client";

import { useState } from "react";
import { Eye, Flag, LayoutGrid, List, ShieldAlert } from "lucide-react";
import { useFlaggedMessages } from "@/hooks/use-messaging";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { FlagResolveModal } from "./flag-resolve-modal";
import { formatRelativeTime } from "@/helpers/messaging";
import type { FlagListItem, FlagStatus } from "@/types/messaging";

const REASON_LABELS: Record<string, string> = {
  inappropriate_content: "Inappropriate content",
  medical_advice: "Medical advice",
  harassment: "Harassment",
  spam: "Spam",
  other: "Other",
};

type FilterTab = "pending" | "reviewed" | "all";

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "all", label: "All" },
];

// -- Flag Card (grid view) ---------------------------------------------------

function FlagCard({
  flag,
  onReview,
}: {
  flag: FlagListItem;
  onReview: (flag: FlagListItem) => void;
}) {
  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/10">
          <Flag className="h-3 w-3" />
          {REASON_LABELS[flag.reason] ?? flag.reason}
        </span>
        {flag.reviewed_at ? (
          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
            Reviewed
          </span>
        ) : (
          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/10">
            Pending
          </span>
        )}
      </div>

      <div className="mt-4">
        <h3 className="truncate font-bold text-slate-900">
          {flag.client_name} ↔ {flag.trainer_name}
        </h3>
        <p className="mt-1 text-xs text-slate-500">Flagged by {flag.flagged_by}</p>
      </div>

      {flag.context && (
        <p className="mt-2 line-clamp-2 text-sm italic text-slate-500">
          &quot;{flag.context}&quot;
        </p>
      )}

      {flag.resolution_notes && (
        <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2">
          <p className="text-xs font-medium text-emerald-700">Resolution:</p>
          <p className="text-xs text-emerald-600">{flag.resolution_notes}</p>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-400">
          {formatRelativeTime(flag.flagged_at)}
        </span>
        {!flag.reviewed_at && (
          <div className="flex items-center gap-1 opacity-100 transition-all md:opacity-0 md:group-hover:opacity-100">
            <button
              onClick={() => onReview(flag)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
              title="Review flag"
            >
              <Eye className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// -- Main Component ----------------------------------------------------------

export function FlaggedMessagesTab() {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [filter, setFilter] = useState<FilterTab>("pending");
  const [resolveFlag, setResolveFlag] = useState<FlagListItem | null>(null);

  const status: FlagStatus | undefined =
    filter === "all" ? undefined : (filter as FlagStatus);
  const { data, isLoading } = useFlaggedMessages(status);
  const flags = data?.data?.flags ?? [];

  return (
    <>
      {/* Toolbar: filter tabs + view toggle */}
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
        <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1 w-fit">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                filter === tab.value
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            onClick={() => setViewMode("list")}
            className={`rounded-lg p-1.5 transition-all ${
              viewMode === "list"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
            }`}
            title="Table view"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`rounded-lg p-1.5 transition-all ${
              viewMode === "grid"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
            }`}
            title="Grid view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
            <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
          <p className="animate-pulse text-sm font-medium text-slate-500">
            Loading flagged messages...
          </p>
        </div>
      )}

      {/* Empty */}
      {!isLoading && flags.length === 0 && (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
          <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
            <ShieldAlert className="h-10 w-10 text-slate-300" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            No flagged messages
          </h3>
          <p className="text-sm text-slate-500">
            {filter === "pending"
              ? "No messages pending review."
              : "No flagged messages found."}
          </p>
        </div>
      )}

      {/* Grid view */}
      {!isLoading && flags.length > 0 && effectiveViewMode === "grid" && (
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {flags.map((flag) => (
            <FlagCard key={flag.flag_id} flag={flag} onReview={setResolveFlag} />
          ))}
        </div>
      )}

      {/* Table view */}
      {!isLoading && flags.length > 0 && effectiveViewMode === "list" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 font-semibold text-slate-600 first:pl-8">
                  Conversation
                </th>
                <th className="px-6 py-4 font-semibold text-slate-600">Flagged By</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Reason</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Date</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Status</th>
                <th className="px-6 py-4 text-right font-semibold text-slate-600" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {flags.map((flag) => (
                <tr
                  key={flag.flag_id}
                  className="group transition-all hover:bg-blue-50/30"
                >
                  <td className="px-6 py-4 pl-8 font-medium text-slate-900">
                    {flag.client_name} ↔ {flag.trainer_name}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{flag.flagged_by}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/10">
                      <Flag className="h-3 w-3" />
                      {REASON_LABELS[flag.reason] ?? flag.reason}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                    {formatRelativeTime(flag.flagged_at)}
                  </td>
                  <td className="px-6 py-4">
                    {flag.reviewed_at ? (
                      <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
                        Reviewed
                      </span>
                    ) : (
                      <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/10">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 pr-6 text-right">
                    {!flag.reviewed_at && (
                      <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                        <button
                          onClick={() => setResolveFlag(flag)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                          title="Review flag"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FlagResolveModal
        open={resolveFlag !== null}
        onOpenChange={(open) => {
          if (!open) setResolveFlag(null);
        }}
        flag={resolveFlag}
      />
    </>
  );
}
