"use client";

import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  MessageSquare,
  Search,
} from "lucide-react";
import { useThreadsList } from "@/hooks/use-messaging";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type {
  ThreadListItem as ThreadListItemType,
  ThreadStatus,
} from "@/types/messaging";
import { ThreadListItem } from "./thread-list-item";
import { ReassignModal } from "./reassign-modal";

type StatusTab = ThreadStatus | "all";

const STATUS_TABS: { label: string; value: StatusTab }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Unassigned", value: "orphaned" },
  { label: "Escalated", value: "escalated" },
];

export function ThreadList() {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [reassignThread, setReassignThread] = useState<ThreadListItemType | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(null);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
    }, 300);
  };

  const handleStatusFilter = (value: StatusTab) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handlePerPage = (value: number) => {
    setPerPage(value);
    setPage(1);
  };

  const { data, isLoading } = useThreadsList({
    status: statusFilter,
    search: debouncedSearch || undefined,
    page,
    limit: perPage,
  });

  const threads = data?.data?.threads ?? [];
  const pagination = data?.data?.pagination;
  const total = pagination?.total_threads ?? 0;
  const totalPages = pagination?.total_pages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <>
      {/* Toolbar: filters + search + view toggle */}
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => handleStatusFilter(tab.value)}
                className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  statusFilter === tab.value
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search */}
          <div className="group relative w-full sm:w-64 md:w-80">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
            </div>
            <input
              type="text"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          {/* View mode toggle */}
          <div className="hidden h-8 w-px bg-slate-200 sm:block" />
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

          {/* Per-page selector */}
          <select
            value={perPage}
            onChange={(e) => handlePerPage(Number(e.target.value))}
            className="hidden h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:block"
          >
            {[10, 20, 50, 100].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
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
            Loading conversations...
          </p>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && threads.length === 0 && (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
          <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
            <MessageSquare className="h-10 w-10 text-slate-300" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            No conversations found
          </h3>
          <p className="text-sm text-slate-500">
            {debouncedSearch
              ? "No conversations match your search."
              : "Start a conversation from a profile."}
          </p>
          {debouncedSearch && (
            <button
              onClick={() => {
                handleSearchChange("");
                setSearch("");
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Grid view */}
      {!isLoading && threads.length > 0 && effectiveViewMode === "grid" && (
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {threads.map((thread) => (
            <ThreadListItem
              key={thread.thread_id}
              thread={thread}
              variant="card"
              onReassign={setReassignThread}
            />
          ))}
        </div>
      )}

      {/* Table view */}
      {!isLoading && threads.length > 0 && effectiveViewMode === "list" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 font-semibold text-slate-600 first:pl-8">
                  Profile
                </th>
                <th className="px-6 py-4 font-semibold text-slate-600">User</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Last Message</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Time</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Status</th>
                <th className="px-6 py-4 text-right font-semibold text-slate-600" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {threads.map((thread) => (
                <ThreadListItem
                  key={thread.thread_id}
                  thread={thread}
                  variant="row"
                  onReassign={setReassignThread}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!isLoading && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
            <span className="font-medium text-slate-900">{to}</span> of{" "}
            <span className="font-medium text-slate-900">{total}</span> results
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {reassignThread && (
        <ReassignModal
          open={reassignThread !== null}
          onOpenChange={(open) => {
            if (!open) setReassignThread(null);
          }}
          threadId={reassignThread.thread_id}
          clientName={reassignThread.client_name}
          currentTrainerName={reassignThread.assigned_trainer_name}
        />
      )}
    </>
  );
}
