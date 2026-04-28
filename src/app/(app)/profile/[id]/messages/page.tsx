"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useThreadsList } from "@/hooks/use-messaging";
import { useProfileDetail } from "@/hooks/use-profile-detail";
import { ChatView } from "@/components/messaging/chat-view";
import { NewThreadModal } from "@/components/messaging/new-thread-modal";
import { MessageSquare } from "lucide-react";

export default function ProfileMessagesPage() {
  const { id } = useParams<{ id: string }>();
  const profileId = id ? Number(id) : null;
  const [newThreadOpen, setNewThreadOpen] = useState(false);
  const [createdThreadId, setCreatedThreadId] = useState<number | null>(null);

  const { data: profile } = useProfileDetail(profileId);
  const clientName = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Profile"
    : "Profile";

  const { data, isLoading } = useThreadsList();
  const threads = data?.data?.threads ?? [];

  // Match thread by client_id (profile ID) or by a just-created thread
  const clientThread =
    threads.find((t) => t.client_id === profileId) ??
    (createdThreadId
      ? threads.find((t) => t.thread_id === createdThreadId)
      : undefined);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!clientThread) {
    return (
      <>
        <div className="flex flex-col items-center justify-center gap-4 py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <MessageSquare className="h-7 w-7 text-slate-400" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-slate-700">No conversation yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Start a conversation with this profile.
            </p>
          </div>
          <button
            onClick={() => setNewThreadOpen(true)}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Start Conversation
          </button>
        </div>
        <NewThreadModal
          open={newThreadOpen}
          onOpenChange={setNewThreadOpen}
          defaultClientId={profileId ?? undefined}
          defaultClientName={clientName}
          onCreated={(threadId) => setCreatedThreadId(threadId)}
        />
      </>
    );
  }

  return (
    <div className="h-125 overflow-hidden rounded-xl border border-slate-200 sm:h-150 lg:h-150">
      <ChatView threadId={clientThread.thread_id} hideBack />
    </div>
  );
}
