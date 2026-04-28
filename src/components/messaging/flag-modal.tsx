"use client";

import { useCallback, useState } from "react";
import { Flag } from "lucide-react";
import { useFlagMessage } from "@/hooks/use-messaging";
import type { FlagReason } from "@/types/messaging";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";

interface FlagModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messageId: number | null;
}

const FLAG_REASONS: { value: FlagReason; label: string }[] = [
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "medical_advice", label: "Medical advice (not qualified)" },
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "other", label: "Other" },
];

export function FlagModal({ open, onOpenChange, messageId }: FlagModalProps) {
  const [reason, setReason] = useState<FlagReason | "">("");
  const [context, setContext] = useState("");

  const flagMutation = useFlagMessage();
  const isFlagging = flagMutation.isPending;
  const canSubmit = reason !== "" && messageId != null && !isFlagging;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setReason("");
        setContext("");
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  const handleSubmit = useCallback(() => {
    if (!canSubmit || !messageId || !reason) return;

    flagMutation.mutate(
      {
        messageId,
        reason: reason as FlagReason,
        context: context.trim() || undefined,
      },
      {
        onSuccess: () => {
          handleOpenChange(false);
        },
      },
    );
  }, [canSubmit, messageId, reason, context, flagMutation, handleOpenChange]);

  return (
    <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Flag className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Flag Message for Review</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            This message will be sent to managers for review.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 md:px-0">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as FlagReason | "")}
              disabled={isFlagging}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            >
              <option value="">Select a reason...</option>
              {FLAG_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">
              Additional context <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Describe why you're flagging this message..."
              rows={3}
              disabled={isFlagging}
              className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            />
          </div>
        </div>

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            onClick={() => handleOpenChange(false)}
            disabled={isFlagging}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {isFlagging ? "Flagging..." : "Submit Flag"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
