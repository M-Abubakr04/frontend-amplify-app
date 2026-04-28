"use client";

import { MessageSquare } from "lucide-react";
import { useThreadsList } from "@/hooks/use-messaging";
import { ChatView } from "./chat-view";

interface ClientChatPageProps {
  clientProfileId?: number;
}

export function ClientChatPage({ clientProfileId }: ClientChatPageProps) {
  const { data, isLoading } = useThreadsList();
  const threads = data?.data?.threads ?? [];

  // Client sees their single thread (first one in mock, in real app filtered by client_id)
  const clientThread = clientProfileId
    ? threads.find((t) => t.client_id === clientProfileId)
    : threads[0];

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!clientThread) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 text-center px-4">
        <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
          <MessageSquare className="h-10 w-10 text-slate-300" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">No conversation yet</h3>
        <p className="text-sm text-slate-500">
          Your user will reach out to you here. You can also start a conversation
          anytime.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)]">
      <ChatView
        threadId={clientThread.thread_id}
        currentUserId={clientThread.client_id}
        isClient
        backHref="/messaging"
      />
    </div>
  );
}
