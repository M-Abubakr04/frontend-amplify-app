"use client";

// ---------------------------------------------------------------------------
// MSG Phase 1 — Messaging Hooks
// Currently backed by mock data. When Philip's v2 API is ready, swap mock
// imports for apiClient.get/post calls using V2_CONFIG.
// ---------------------------------------------------------------------------

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  ThreadsFilterParams,
  FlagReason,
  FlagStatus,
  SenderType,
} from "@/types/messaging";

// Mock API — replace with apiClient when backend is ready
import {
  getThreads,
  getThread,
  sendMessage,
  createThread,
  markAsRead,
  flagMessage,
  reassignThread,
  addParticipant,
  getFlags,
  resolveFlag,
} from "@/lib/mock-messaging";

// -- V2 Config (for when real API is available) -----------------------------
// const V2_CONFIG = {
//   baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
//   timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
// };

// -- Query Keys -------------------------------------------------------------

const MSG_THREADS_LIST_KEY = "message-threads-list";
const MSG_THREAD_KEY = "message-thread";
const MSG_FLAGS_KEY = "message-flags";

// -- Query Hooks ------------------------------------------------------------

export function useThreadsList(filters?: ThreadsFilterParams) {
  return useQuery({
    queryKey: [
      MSG_THREADS_LIST_KEY,
      filters?.status,
      filters?.search,
      filters?.page,
      filters?.limit,
    ],
    queryFn: () => getThreads(filters),
    // When using real API:
    // queryFn: async () => {
    //   const res = await apiClient.get("/v2/message_threads", { params: filters, ...V2_CONFIG });
    //   return res.data;
    // },
  });
}

export function useThread(threadId: number | null) {
  const id = threadId == null ? null : threadId;

  return useQuery({
    queryKey: [MSG_THREAD_KEY, id],
    queryFn: () => {
      if (id == null) throw new Error("Thread id required");
      return getThread(id);
      // When using real API:
      // const res = await apiClient.get(`/v2/message_threads/${id}`, V2_CONFIG);
      // return res.data;
    },
    enabled: id != null,
  });
}

export function useFlaggedMessages(status?: FlagStatus) {
  return useQuery({
    queryKey: [MSG_FLAGS_KEY, status],
    queryFn: () => getFlags(status),
    // When using real API:
    // queryFn: async () => {
    //   const res = await apiClient.get("/v2/message_flags", { params: { status }, ...V2_CONFIG });
    //   return res.data;
    // },
  });
}

// -- Mutation Hooks ---------------------------------------------------------

export function useSendMessage(threadId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      body: string;
      senderType: SenderType;
      senderId: number;
      senderName: string;
    }) => {
      if (threadId == null) throw new Error("Thread id required");
      return sendMessage(
        threadId,
        data.body,
        data.senderType,
        data.senderId,
        data.senderName,
      );
      // When using real API:
      // return apiClient.post("/v2/messages", { thread_id: threadId, body: data.body }, V2_CONFIG);
    },
    onSuccess: () => {
      if (threadId != null) {
        queryClient.invalidateQueries({ queryKey: [MSG_THREAD_KEY, threadId] });
      }
      queryClient.invalidateQueries({ queryKey: [MSG_THREADS_LIST_KEY] });
    },
    onError: () => {
      toast.error("Failed to send message.");
    },
  });
}

export function useCreateThread() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      clientId: number;
      initialMessage: string;
      clientName?: string;
      senderId?: number;
      senderName?: string;
    }) => {
      return createThread(
        data.clientId,
        data.initialMessage,
        data.clientName,
        data.senderId,
        data.senderName,
      );
      // When using real API:
      // return apiClient.post("/v2/message_threads", { client_id: data.clientId, initial_message: data.initialMessage }, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [MSG_THREADS_LIST_KEY] });
      toast.success("Conversation started.");
    },
    onError: () => {
      toast.error("Failed to start conversation.");
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: number) => {
      return markAsRead(messageId);
      // When using real API:
      // return apiClient.patch(`/v2/messages/${messageId}/read`, { read_at: new Date().toISOString() }, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [MSG_THREADS_LIST_KEY] });
    },
  });
}

export function useFlagMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      messageId: number;
      reason: FlagReason;
      context?: string;
    }) => {
      return flagMessage(data.messageId, data.reason, data.context);
      // When using real API:
      // return apiClient.post("/v2/message_flags", data, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [MSG_FLAGS_KEY] });
      queryClient.invalidateQueries({ queryKey: [MSG_THREAD_KEY] });
      toast.success("Message flagged for review.");
    },
    onError: () => {
      toast.error("Failed to flag message.");
    },
  });
}

export function useReassignThread() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      threadId: number;
      newTrainerId: number;
      newTrainerName?: string;
      reason?: string;
      notifyClient?: boolean;
    }) => {
      return reassignThread(data.threadId, data.newTrainerId, data.newTrainerName);
      // When using real API:
      // return apiClient.post("/v2/thread_assignments", { thread_id: data.threadId, new_trainer_id: data.newTrainerId, reason: data.reason, notify_client: data.notifyClient ?? true }, V2_CONFIG);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [MSG_THREAD_KEY, variables.threadId],
      });
      queryClient.invalidateQueries({ queryKey: [MSG_THREADS_LIST_KEY] });
      toast.success("Thread reassigned.");
    },
    onError: () => {
      toast.error("Failed to reassign thread.");
    },
  });
}

export function useAddParticipant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      threadId: number;
      userId: number;
      role: SenderType;
      userName?: string;
    }) => {
      return addParticipant(data.threadId, data.userId, data.role, data.userName);
      // When using real API:
      // return apiClient.post("/v2/thread_participants", data, V2_CONFIG);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [MSG_THREAD_KEY, variables.threadId],
      });
      toast.success("Joined conversation.");
    },
    onError: () => {
      toast.error("Failed to join conversation.");
    },
  });
}

export function useResolveFlag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { flagId: number; resolutionNotes: string }) => {
      return resolveFlag(data.flagId, data.resolutionNotes);
      // When using real API:
      // return apiClient.patch(`/v2/message_flags/${data.flagId}`, { reviewed_at: new Date().toISOString(), resolution_notes: data.resolutionNotes }, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [MSG_FLAGS_KEY] });
      toast.success("Flag resolved.");
    },
    onError: () => {
      toast.error("Failed to resolve flag.");
    },
  });
}
