"use client";

import { useCallback, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useResolveFlag, useThread } from "@/hooks/use-messaging";
import type { FlagListItem } from "@/types/messaging";
import { formatRelativeTime } from "@/helpers/messaging";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";

interface FlagResolveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flag: FlagListItem | null;
}

const REASON_LABELS: Record<string, string> = {
  inappropriate_content: "Inappropriate content",
  medical_advice: "Medical advice (not qualified)",
  harassment: "Harassment",
  spam: "Spam",
  other: "Other",
};

export function FlagResolveModal({ open, onOpenChange, flag }: FlagResolveModalProps) {
  const [notes, setNotes] = useState("");

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) setNotes("");
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  const { data: threadData } = useThread(flag?.thread_id ?? null);
  const threadMessages = threadData?.data?.messages ?? [];

  const resolve = useResolveFlag();
  const isResolving = resolve.isPending;
  const canSubmit = notes.trim().length > 0 && flag != null && !isResolving;

  const handleResolve = useCallback(
    (action: string) => {
      if (!flag || notes.trim().length === 0) return;

      resolve.mutate(
        {
          flagId: flag.flag_id,
          resolutionNotes: `[${action}] ${notes.trim()}`,
        },
        {
          onSuccess: () => {
            handleOpenChange(false);
          },
        },
      );
    },
    [flag, notes, resolve, handleOpenChange],
  );

  if (!flag) return null;

  return (
    <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Review Flagged Message</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Review and take action on this flagged message.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 md:px-0">
          {/* Flag details */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                {flag.client_name} ↔ {flag.trainer_name}
              </span>
              <span className="text-xs text-slate-400">
                {formatRelativeTime(flag.flagged_at)}
              </span>
            </div>
            <div>
              <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/10">
                {REASON_LABELS[flag.reason] ?? flag.reason}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Flagged by: <span className="font-medium">{flag.flagged_by}</span>
            </p>
            {flag.context && (
              <p className="text-sm text-slate-500 italic">
                &quot;{flag.context}&quot;
              </p>
            )}
          </div>

          {/* Conversation context */}
          {threadMessages.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <span className="text-xs font-medium text-slate-500">
                Conversation context
              </span>
              {(() => {
                const flagIdx = threadMessages.findIndex(
                  (m) => m.id === flag.message_id,
                );
                if (flagIdx === -1) return null;
                const start = Math.max(0, flagIdx - 3);
                const contextSlice = threadMessages.slice(start, flagIdx + 1);
                return contextSlice.map((m) => {
                  const isFlagged = m.id === flag.message_id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-lg p-3 ${
                        isFlagged
                          ? "border border-rose-200 border-l-2 border-l-rose-400 bg-rose-50"
                          : "border border-slate-100 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-slate-600">
                          {m.sender_name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatRelativeTime(m.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {m.body}
                      </p>
                    </div>
                  );
                });
              })()}
            </div>
          )}

          {/* Resolution notes */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">
              Resolution notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the action taken..."
              rows={3}
              disabled={isResolving}
              className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            />
          </div>
        </div>

        <ResponsiveModalFooter className="flex-col gap-2 md:flex-row md:gap-3">
          <button
            onClick={() => handleResolve("Escalate to HR")}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50 md:w-auto md:px-4"
          >
            Escalate to HR
          </button>
          <button
            onClick={() => handleResolve("Warn User")}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-400 disabled:opacity-50 md:w-auto md:px-4"
          >
            Warn User
          </button>
          <button
            onClick={() => handleResolve("No Action")}
            disabled={!canSubmit}
            className="w-full rounded-xl border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 md:w-auto md:px-4"
          >
            No Action
          </button>
          <button
            onClick={() => handleOpenChange(false)}
            disabled={isResolving}
            className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:w-auto md:px-4"
          >
            Cancel
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
