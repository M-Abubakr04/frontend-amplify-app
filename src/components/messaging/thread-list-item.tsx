"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, UserRoundPlus } from "lucide-react";
import type { ThreadListItem as ThreadListItemType } from "@/types/messaging";
import {
  formatRelativeTime,
  threadStatusBadgeClasses,
  threadStatusLabel,
  getInitials,
} from "@/helpers/messaging";

interface ThreadListItemProps {
  thread: ThreadListItemType;
  variant: "card" | "row";
  onReassign?: (thread: ThreadListItemType) => void;
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
      {getInitials(name)}
    </div>
  );
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

// -- Card View (mobile / grid) -----------------------------------------------

function ThreadCard({
  thread,
  onReassign,
}: {
  thread: ThreadListItemType;
  onReassign?: (thread: ThreadListItemType) => void;
}) {
  const router = useRouter();

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-5">
      <div className="flex items-start justify-between">
        <Avatar name={thread.client_name} />
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-medium ${threadStatusBadgeClasses(thread.thread_status)}`}
        >
          {threadStatusLabel(thread.thread_status)}
        </span>
      </div>

      <Link href={`/messaging/${thread.thread_id}`} className="mt-4 block">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-bold text-slate-900">{thread.client_name}</h3>
          <UnreadBadge count={thread.unread_count} />
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {thread.assigned_trainer_name ?? (
            <span className="font-medium text-amber-600">Unassigned</span>
          )}
        </p>

        {thread.last_message_preview && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-500">
            {thread.last_message_preview}
          </p>
        )}
      </Link>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-400">
          {formatRelativeTime(thread.last_message_at)}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => router.push(`/messaging/${thread.thread_id}`)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
            title="View conversation"
          >
            <Eye className="h-4 w-4" />
          </button>
          {onReassign && (
            <button
              onClick={() => onReassign(thread)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
              title="Reassign"
            >
              <UserRoundPlus className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// -- Table Row View (desktop / list) ------------------------------------------

function ThreadRow({
  thread,
  onReassign,
}: {
  thread: ThreadListItemType;
  onReassign?: (thread: ThreadListItemType) => void;
}) {
  const router = useRouter();

  return (
    <tr
      onClick={() => router.push(`/messaging/${thread.thread_id}`)}
      className="group cursor-pointer transition-all hover:bg-blue-50/30"
    >
      <td className="px-6 py-4 pl-8">
        <div className="flex items-center gap-3">
          <Avatar name={thread.client_name} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium text-slate-900">
                {thread.client_name}
              </span>
              <UnreadBadge count={thread.unread_count} />
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-slate-600">
        {thread.assigned_trainer_name ?? (
          <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/10">
            Unassigned
          </span>
        )}
      </td>
      <td className="px-6 py-4 max-w-75">
        <p className="line-clamp-1 text-slate-500">
          {thread.last_message_preview || "No messages yet"}
        </p>
      </td>
      <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
        {formatRelativeTime(thread.last_message_at)}
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${threadStatusBadgeClasses(thread.thread_status)}`}
        >
          {threadStatusLabel(thread.thread_status)}
        </span>
      </td>
      <td className="px-6 py-4 pr-6 text-right">
        <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/messaging/${thread.thread_id}`);
            }}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
            title="View conversation"
          >
            <Eye className="h-4 w-4" />
          </button>
          {onReassign && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReassign(thread);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
              title="Reassign"
            >
              <UserRoundPlus className="h-4 w-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

// -- Export -------------------------------------------------------------------

export function ThreadListItem({ thread, variant, onReassign }: ThreadListItemProps) {
  if (variant === "card") return <ThreadCard thread={thread} onReassign={onReassign} />;
  return <ThreadRow thread={thread} onReassign={onReassign} />;
}
