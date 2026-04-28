"use client";

import { UserPlus } from "lucide-react";
import { useAddParticipant } from "@/hooks/use-messaging";
import { formatRelativeTime, getInitials, getUserName } from "@/helpers/messaging";
import type { MessageParticipant, SenderType } from "@/types/messaging";

interface ParticipantListProps {
  threadId: number;
  participants: MessageParticipant[];
  currentUserId: number;
}

const ROLE_LABELS: Record<SenderType, string> = {
  trainer: "Trainer",
  client: "Client",
  supervisor: "Supervisor",
  admin: "Admin",
  system: "System",
};

const ROLE_COLORS: Record<SenderType, string> = {
  trainer: "bg-blue-50 text-blue-700",
  client: "bg-slate-100 text-slate-600",
  supervisor: "bg-amber-50 text-amber-700",
  admin: "bg-violet-50 text-violet-700",
  system: "bg-slate-100 text-slate-500",
};

export function ParticipantList({
  threadId,
  participants,
  currentUserId,
}: ParticipantListProps) {
  const addParticipant = useAddParticipant();
  const isJoining = addParticipant.isPending;

  const isCurrentUserParticipant = participants.some(
    (p) => p.user_id === currentUserId,
  );

  const handleJoin = () => {
    addParticipant.mutate({
      threadId,
      userId: currentUserId,
      role: "supervisor" as SenderType,
      userName: getUserName(currentUserId),
    });
  };

  return (
    <div className="border-b border-slate-200 bg-slate-50/50 px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Participants ({participants.length})
        </p>
        {!isCurrentUserParticipant && (
          <button
            onClick={handleJoin}
            disabled={isJoining}
            className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {isJoining ? "Joining..." : "Join Conversation"}
          </button>
        )}
      </div>

      {participants.length === 0 ? (
        <p className="text-xs text-slate-400">No participants yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {participants.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                {getInitials(getUserName(p.user_id))}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-900">
                  {getUserName(p.user_id)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {formatRelativeTime(p.joined_at)}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${ROLE_COLORS[p.role] ?? "bg-slate-100 text-slate-600"}`}
              >
                {ROLE_LABELS[p.role] ?? p.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
