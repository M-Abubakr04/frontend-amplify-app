"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { useCreateThread } from "@/hooks/use-messaging";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";

interface NewThreadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-fill client ID (when opening from a profile page) */
  defaultClientId?: number;
  /** Pre-fill client name */
  defaultClientName?: string;
  /** Called after thread is created. If not provided, navigates to /messaging/[threadId] */
  onCreated?: (threadId: number) => void;
}

export function NewThreadModal({
  open,
  onOpenChange,
  defaultClientId,
  defaultClientName,
  onCreated,
}: NewThreadModalProps) {
  const router = useRouter();
  const [clientName, setClientName] = useState(defaultClientName ?? "");
  const [message, setMessage] = useState("");

  const createThread = useCreateThread();
  const isCreating = createThread.isPending;
  const effectiveClientName = (defaultClientName ?? clientName).trim();
  const canSubmit =
    effectiveClientName.length > 0 && message.trim().length > 0 && !isCreating;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setClientName(defaultClientName ?? "");
        setMessage("");
      }
      onOpenChange(nextOpen);
    },
    [defaultClientName, onOpenChange],
  );

  const handleSubmit = useCallback(() => {
    if (!canSubmit) return;

    const clientId = defaultClientId ?? Math.floor(Math.random() * 1000) + 200;

    createThread.mutate(
      {
        clientId,
        initialMessage: message.trim(),
        clientName: (defaultClientName ?? clientName).trim() || undefined,
      },
      {
        onSuccess: (data) => {
          const threadId = data.data.thread_id;
          handleOpenChange(false);
          if (onCreated) {
            onCreated(threadId);
          } else {
            router.push(`/messaging/${threadId}`);
          }
        },
      },
    );
  }, [
    canSubmit,
    defaultClientId,
    defaultClientName,
    clientName,
    message,
    createThread,
    handleOpenChange,
    onCreated,
    router,
  ]);

  return (
    <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            New Conversation
          </ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Start a new message thread with a profile.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="space-y-4 px-4 py-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Client
            </label>
            {defaultClientName ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900">
                {defaultClientName}
              </div>
            ) : (
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Profile name..."
                disabled={isCreating}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
              />
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your first message..."
              rows={3}
              disabled={isCreating}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
            />
          </div>
        </div>

        <ResponsiveModalFooter>
          <button
            onClick={() => handleOpenChange(false)}
            disabled={isCreating}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCreating ? "Sending..." : "Start Conversation"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
