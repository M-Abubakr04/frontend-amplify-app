"use client";

import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, UserRoundPlus, Users } from "lucide-react";
import Link from "next/link";
import { useThread, useFlaggedMessages } from "@/hooks/use-messaging";
import { MessageList } from "./message-list";
import { MessageComposer } from "./message-composer";
import { ReassignModal } from "./reassign-modal";
import { FlagModal } from "./flag-modal";
import { ParticipantList } from "./participant-list";
import {
  getInitials,
  getUserName,
  threadStatusBadgeClasses,
  threadStatusLabel,
} from "@/helpers/messaging";

interface ChatViewProps {
  threadId: number;
  currentUserId?: number;
  /** Role of the current user — defaults to "trainer". Clients get their own prop via isClient. */
  currentUserRole?: "trainer" | "supervisor" | "admin";
  backHref?: string;
  /** If true, hides manager features (reassign, participants). Clients can still flag and send. */
  isClient?: boolean;
  /** If true, hides the back arrow (e.g. when embedded in a profile tab). */
  hideBack?: boolean;
}

function ChatSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
        <div className="space-y-1.5">
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <div className="flex-1 space-y-4 p-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
          >
            <div className="h-12 w-2/5 animate-pulse rounded-2xl bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatView({
  threadId,
  currentUserId = 789,
  currentUserRole = "trainer",
  backHref = "/messaging",
  isClient = false,
  hideBack = false,
}: ChatViewProps) {
  const { data, isLoading, isError } = useThread(threadId);
  const thread = data?.data;

  const [reassignOpen, setReassignOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagMessageId, setFlagMessageId] = useState<number | null>(null);
  const [participantsOpen, setParticipantsOpen] = useState(false);

  const { data: flagsData } = useFlaggedMessages("pending");
  const flaggedMessages = new Map(
    (flagsData?.data?.flags ?? []).map((f) => [f.message_id, f.reason]),
  );

  const handleFlagMessage = (messageId: number) => {
    setFlagMessageId(messageId);
    setFlagOpen(true);
  };

  if (isLoading) return <ChatSkeleton />;

  if (isError || !thread) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
        <p className="text-sm">Thread not found.</p>
        <Link
          href={backHref}
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Back to messages
        </Link>
      </div>
    );
  }

  const clientName = thread.client.name;
  const trainerName = thread.assigned_trainer?.name ?? null;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          {!isClient && !hideBack && (
            <Link
              href={backHref}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-600">
            {getInitials(isClient ? "TrainerMetrics" : clientName)}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-slate-900">
              {isClient ? "Your Conversation" : clientName}
            </h2>
            <p className="truncate text-xs text-slate-500">
              {isClient
                ? `Assisted by ${trainerName ?? "your gym"}`
                : `Assisted by ${trainerName ?? "Unassigned"}`}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${threadStatusBadgeClasses(thread.thread_status)}`}
          >
            {threadStatusLabel(thread.thread_status)}
          </span>

          {/* Manager-only: Participants toggle */}
          {!isClient && (
            <button
              onClick={() => setParticipantsOpen((o) => !o)}
              className={`flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                participantsOpen
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
              title="Toggle participants"
            >
              <Users className="h-4 w-4" />
              <span>{thread.participants.length}</span>
              {participantsOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          )}

          {/* Manager-only: Reassign button */}
          {!isClient && (
            <button
              onClick={() => setReassignOpen(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
              title="Reassign conversation"
            >
              <UserRoundPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Reassign</span>
            </button>
          )}
        </div>
      </div>

      {/* Manager-only: Participant list panel */}
      {!isClient && participantsOpen && (
        <ParticipantList
          threadId={threadId}
          participants={thread.participants}
          currentUserId={currentUserId}
        />
      )}

      {/* Escalation banner */}
      {thread.thread_status === "escalated" && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-xs text-amber-700">
            {isClient ? (
              <>
                Your user has changed.{" "}
                {thread.assigned_trainer
                  ? `You're now assisted by ${thread.assigned_trainer.name}.`
                  : "A new user will be assigned shortly."}
              </>
            ) : (
              <>
                This conversation was auto-assigned due to user change.{" "}
                {thread.assigned_trainer
                  ? `Now handled by ${thread.assigned_trainer.name}.`
                  : "Awaiting user assignment."}
              </>
            )}
          </p>
        </div>
      )}

      {thread.thread_status === "orphaned" && (
        <div className="flex flex-col gap-2 border-b border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-red-700">
            {isClient
              ? "We're finding someone to help you. You'll hear back shortly."
              : "No user assigned. This conversation needs attention."}
          </p>
          {!isClient && (
            <button
              onClick={() => setReassignOpen(true)}
              className="shrink-0 rounded-lg bg-red-100 px-3 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-200"
            >
              Assign User
            </button>
          )}
        </div>
      )}

      {/* Messages */}
      <MessageList
        messages={thread.messages}
        currentUserId={currentUserId}
        onFlagMessage={handleFlagMessage}
        flaggedMessages={flaggedMessages}
        isLoading={isLoading}
      />

      {/* Composer */}
      <MessageComposer
        threadId={threadId}
        senderType={isClient ? "client" : currentUserRole}
        senderId={currentUserId}
        senderName={isClient ? clientName : getUserName(currentUserId)}
      />

      {/* Modals */}
      {!isClient && (
        <ReassignModal
          open={reassignOpen}
          onOpenChange={setReassignOpen}
          threadId={threadId}
          clientName={clientName}
          currentTrainerName={trainerName}
        />
      )}
      <FlagModal open={flagOpen} onOpenChange={setFlagOpen} messageId={flagMessageId} />
    </div>
  );
}
