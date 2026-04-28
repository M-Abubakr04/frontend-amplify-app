"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { ThreadList } from "@/components/messaging/thread-list";
import { FlaggedMessagesTab } from "@/components/messaging/flagged-messages-tab";
import { NewThreadModal } from "@/components/messaging/new-thread-modal";
import { NeedsAttentionSection } from "@/components/messaging/needs-attention-section";
import { ReassignModal } from "@/components/messaging/reassign-modal";
import { ClientChatPage } from "@/components/messaging/client-chat-page";
import { useFlaggedMessages, useThreadsList } from "@/hooks/use-messaging";
import type { InboxTab, ThreadListItem } from "@/types/messaging";

// TODO: Get role + profile ID from auth context when available. For now, default to "admin".
// Change to "client" to test the client view.
const MOCK_USER_ROLE: "admin" | "supervisor" | "trainer" | "client" = "admin";
// TODO: Replace with auth context user.profile_id when backend supports it.
const MOCK_CLIENT_PROFILE_ID = 100;
export default function MessagingInboxPage() {
  const [activeTab, setActiveTab] = useState<InboxTab>("conversations");
  const [newThreadOpen, setNewThreadOpen] = useState(false);
  const [reassignThread, setReassignThread] = useState<ThreadListItem | null>(null);

  const { data: flagsData } = useFlaggedMessages("pending");
  const pendingFlagCount = flagsData?.data?.flags?.length ?? 0;

  const { data: threadsData } = useThreadsList();
  const allThreads = threadsData?.data?.threads ?? [];

  // Client view: show only their conversation
  if (MOCK_USER_ROLE === "client") {
    return <ClientChatPage clientProfileId={MOCK_CLIENT_PROFILE_ID} />;
  }

  return (
    <>
      {/* Page header */}
      <div className="relative z-0 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
                Messages
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage conversations and flagged messages.
              </p>
            </div>
            {activeTab === "conversations" && (
              <div className="flex gap-3">
                <button
                  onClick={() => setNewThreadOpen(true)}
                  className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Conversation</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Needs attention section */}
      {allThreads.length > 0 && (
        <div className="px-4 pt-6 md:px-8 lg:px-10">
          <NeedsAttentionSection threads={allThreads} onReassign={setReassignThread} />
        </div>
      )}

      {/* Content container */}
      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Tabs header */}
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:px-6 lg:py-5">
            <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
              <button
                onClick={() => setActiveTab("conversations")}
                className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  activeTab === "conversations"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                Conversations
              </button>
              <button
                onClick={() => setActiveTab("flagged")}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  activeTab === "flagged"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                Flagged Messages
                {pendingFlagCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {pendingFlagCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Tab content */}
          <div className="flex-1">
            {activeTab === "conversations" && <ThreadList />}
            {activeTab === "flagged" && <FlaggedMessagesTab />}
          </div>
        </div>
      </div>

      <NewThreadModal open={newThreadOpen} onOpenChange={setNewThreadOpen} />

      {reassignThread && (
        <ReassignModal
          open={reassignThread !== null}
          onOpenChange={(open) => {
            if (!open) setReassignThread(null);
          }}
          threadId={reassignThread.thread_id}
          clientName={reassignThread.client_name}
          currentTrainerName={reassignThread.assigned_trainer_name}
        />
      )}
    </>
  );
}
