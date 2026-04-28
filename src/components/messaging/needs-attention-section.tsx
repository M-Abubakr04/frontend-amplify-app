"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, UserRoundPlus } from "lucide-react";
import type { ThreadListItem } from "@/types/messaging";
import {
  threadStatusBadgeClasses,
  threadStatusLabel,
  formatRelativeTime,
  getInitials,
} from "@/helpers/messaging";

interface NeedsAttentionSectionProps {
  threads: ThreadListItem[];
  onReassign: (thread: ThreadListItem) => void;
}

export function NeedsAttentionSection({
  threads,
  onReassign,
}: NeedsAttentionSectionProps) {
  const router = useRouter();

  const attentionThreads = threads.filter(
    (t) => t.thread_status === "escalated" || t.thread_status === "orphaned",
  );

  if (attentionThreads.length === 0) return null;

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 lg:p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
        </div>
        <h3 className="text-sm font-semibold text-amber-900">
          {attentionThreads.length} Thread
          {attentionThreads.length > 1 ? "s" : ""} Need
          {attentionThreads.length === 1 ? "s" : ""} Attention
        </h3>
      </div>

      <div className="space-y-2">
        {attentionThreads.map((thread) => (
          <div
            key={thread.thread_id}
            className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
              {getInitials(thread.client_name)}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {thread.client_name}
              </p>
              <p className="text-xs text-slate-500">
                {thread.thread_status === "orphaned"
                  ? "No user assigned"
                  : "Auto-assigned — needs review"}
                {" · "}
                {formatRelativeTime(thread.last_message_at)}
              </p>
            </div>

            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${threadStatusBadgeClasses(thread.thread_status)}`}
            >
              {threadStatusLabel(thread.thread_status)}
            </span>

            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => router.push(`/messaging/${thread.thread_id}`)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                title="View conversation"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                onClick={() => onReassign(thread)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                title="Reassign"
              >
                <UserRoundPlus className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
