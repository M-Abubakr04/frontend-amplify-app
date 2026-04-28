"use client";

import { Flag } from "lucide-react";
import { formatRelativeTime } from "@/helpers/messaging";
import type { Message, SenderType } from "@/types/messaging";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  onFlag?: (messageId: number) => void;
  /** If set, message is already flagged — show indicator with reason */
  flagReason?: string;
}

function senderRoleLabel(type: SenderType): string | null {
  if (type === "supervisor") return "Supervisor";
  if (type === "admin") return "Admin";
  return null;
}

const REASON_LABELS: Record<string, string> = {
  inappropriate_content: "Inappropriate content",
  medical_advice: "Medical advice",
  harassment: "Harassment",
  spam: "Spam",
  other: "Other",
};

export function MessageBubble({
  message,
  isOwn,
  onFlag,
  flagReason,
}: MessageBubbleProps) {
  if (message.deleted_by_sender) {
    return (
      <div className="flex justify-center py-1">
        <span className="text-xs italic text-slate-400">Message removed</span>
      </div>
    );
  }

  const roleLabel = senderRoleLabel(message.sender_type);

  return (
    <div className={`group flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div
        className={`relative max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 ${
          isOwn
            ? "bg-blue-600 text-white rounded-br-md"
            : "bg-slate-100 text-slate-900 rounded-bl-md"
        }`}
      >
        {!isOwn && (
          <div className="mb-0.5 flex items-center gap-1.5">
            <span className="text-xs font-semibold">{message.sender_name}</span>
            {roleLabel && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                {roleLabel}
              </span>
            )}
          </div>
        )}

        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {message.body}
        </p>

        <div
          className={`mt-1 flex items-center gap-2 ${
            isOwn ? "justify-end" : "justify-between"
          }`}
        >
          <span className={`text-[10px] ${isOwn ? "text-blue-200" : "text-slate-400"}`}>
            {formatRelativeTime(message.created_at)}
          </span>

          {!isOwn && flagReason && (
            <span
              className="rounded p-1"
              title={`Flagged: ${REASON_LABELS[flagReason] ?? flagReason}`}
            >
              <Flag className="h-3.5 w-3.5 text-red-500" />
            </span>
          )}
          {!isOwn && !flagReason && onFlag && (
            <button
              onClick={() => onFlag(message.id)}
              className="rounded p-1 opacity-0 transition-all group-hover:opacity-100 focus:opacity-100 hover:bg-red-50"
              title="Flag message"
            >
              <Flag className="h-3.5 w-3.5 text-slate-400 hover:text-red-500" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
