"use client";

import { useParams } from "next/navigation";
import { ChatView } from "@/components/messaging/chat-view";

export default function ThreadDetailPage() {
  const { threadId } = useParams<{ threadId: string }>();
  const id = threadId ? Number(threadId) : null;

  if (id == null || isNaN(id)) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-slate-400">
        Invalid thread.
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] pb-[env(safe-area-inset-bottom)]">
      <ChatView threadId={id} />
    </div>
  );
}
