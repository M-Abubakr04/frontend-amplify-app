"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2, SendHorizonal } from "lucide-react";
import { useSendMessage } from "@/hooks/use-messaging";

interface MessageComposerProps {
  threadId: number;
  senderType: "trainer" | "client" | "supervisor" | "admin";
  senderId: number;
  senderName: string;
}

export function MessageComposer({
  threadId,
  senderType,
  senderId,
  senderName,
}: MessageComposerProps) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sendMutation = useSendMessage(threadId);
  const isSending = sendMutation.isPending;
  const canSend = text.trim().length > 0 && !isSending;

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, []);

  const handleSend = useCallback(() => {
    const body = text.trim();
    if (!body) return;

    sendMutation.mutate(
      {
        body,
        senderType,
        senderId,
        senderName,
      },
      {
        onSuccess: () => {
          setText("");
          const el = textareaRef.current;
          if (el) {
            el.style.height = "auto";
            el.focus();
          }
        },
      },
    );
  }, [text, sendMutation, senderType, senderId, senderName]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (canSend) handleSend();
      }
    },
    [canSend, handleSend],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setText(e.target.value);
      resizeTextarea();
    },
    [resizeTextarea],
  );

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          disabled={isSending}
          className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
        />
        <button
          onClick={handleSend}
          disabled={!canSend}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizonal className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
