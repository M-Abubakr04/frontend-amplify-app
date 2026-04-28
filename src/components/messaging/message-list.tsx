"use client";

import { useEffect, useRef } from "react";
import { MessageBubble } from "./message-bubble";
import type { Message } from "@/types/messaging";

interface MessageListProps {
  messages: Message[];
  currentUserId: number;
  onFlagMessage?: (messageId: number) => void;
  flaggedMessages?: Map<number, string>;
  isLoading?: boolean;
}

function formatDateSeparator(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();

  const dateDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - dateDay.getTime()) / 86400000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function getDateKey(dateStr: string): string {
  return new Date(dateStr).toDateString();
}

function MessageSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`h-12 animate-pulse rounded-2xl bg-slate-100 ${
              i % 3 === 0 ? "w-3/5" : i % 3 === 1 ? "w-2/5" : "w-1/2"
            }`}
          />
        </div>
      ))}
    </div>
  );
}

export function MessageList({
  messages,
  currentUserId,
  onFlagMessage,
  flaggedMessages,
  isLoading,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (isLoading) return <MessageSkeleton />;

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center">
        <p className="text-sm text-slate-400">
          Start the conversation by sending a message below.
        </p>
      </div>
    );
  }

  const messagesWithSeparators = messages.map((msg, idx) => {
    const dateKey = getDateKey(msg.created_at);
    const prevDateKey = idx > 0 ? getDateKey(messages[idx - 1].created_at) : "";
    const showSeparator = dateKey !== prevDateKey;
    return { msg, showSeparator };
  });

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4">
      <div className="space-y-3">
        {messagesWithSeparators.map(({ msg, showSeparator }) => (
          <div key={msg.id}>
            {showSeparator && (
              <div className="flex items-center justify-center py-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                  {formatDateSeparator(msg.created_at)}
                </span>
              </div>
            )}
            {msg.sender_type === "system" ? (
              <div className="flex items-center justify-center py-2">
                <span className="text-xs text-slate-400">{msg.body}</span>
              </div>
            ) : (
              <MessageBubble
                message={msg}
                isOwn={msg.sender_id === currentUserId}
                onFlag={flaggedMessages?.has(msg.id) ? undefined : onFlagMessage}
                flagReason={flaggedMessages?.get(msg.id)}
              />
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
