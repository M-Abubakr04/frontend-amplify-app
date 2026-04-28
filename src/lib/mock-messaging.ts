// ---------------------------------------------------------------------------
// MSG Phase 1 — Mock API Layer
// Simulates v2 endpoints until Philip's backend is ready (April 2026).
// Replace mock calls with apiClient.get/post when real API is available.
// ---------------------------------------------------------------------------

import type {
  ThreadListItem,
  ThreadDetailResponse,
  ThreadsListResponse,
  FlagsListResponse,
  FlagListItem,
  Message,
  MessageParticipant,
  SenderType,
  FlagReason,
  CreateThreadResponse,
  SendMessageResponse,
  ThreadsFilterParams,
  FlagStatus,
} from "@/types/messaging";

// -- Helpers ----------------------------------------------------------------

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const randomDelay = () => delay(200 + Math.random() * 300);
let nextMessageId = 100;
let nextThreadId = 10;
let nextFlagId = 10;

// -- Mock Data --------------------------------------------------------------

const mockThreads: ThreadListItem[] = [
  {
    thread_id: 1,
    client_id: 100,
    client_name: "Sarah Johnson",
    client_avatar: null,
    assigned_trainer_name: "Mike Smith",
    last_message_preview: "Sure! What day works better for you?",
    last_message_at: "2026-03-29T11:15:00Z",
    unread_count: 2,
    thread_status: "active",
  },
  {
    thread_id: 2,
    client_id: 200,
    client_name: "John Davis",
    client_avatar: null,
    assigned_trainer_name: "Mike Smith",
    last_message_preview: "My knee is still bothering me after squats",
    last_message_at: "2026-03-28T14:30:00Z",
    unread_count: 0,
    thread_status: "active",
  },
  {
    thread_id: 3,
    client_id: 300,
    client_name: "Lisa Martinez",
    client_avatar: null,
    assigned_trainer_name: null,
    last_message_preview: "Is anyone there? I need to reschedule.",
    last_message_at: "2026-03-26T09:00:00Z",
    unread_count: 1,
    thread_status: "orphaned",
  },
  {
    thread_id: 4,
    client_id: 400,
    client_name: "Tom Wilson",
    client_avatar: null,
    assigned_trainer_name: "Jane Doe",
    last_message_preview: "Hi Tom! I'm Coach Jane, I'll be helping you.",
    last_message_at: "2026-03-27T16:45:00Z",
    unread_count: 0,
    thread_status: "escalated",
  },
  {
    thread_id: 5,
    client_id: 500,
    client_name: "Emily Chen",
    client_avatar: null,
    assigned_trainer_name: "Mike Smith",
    last_message_preview: "Great workout today! See you Thursday.",
    last_message_at: "2026-03-29T18:00:00Z",
    unread_count: 0,
    thread_status: "active",
  },
  {
    thread_id: 6,
    client_id: 600,
    client_name: "Robert Brown",
    client_avatar: null,
    assigned_trainer_name: "Jane Doe",
    last_message_preview: "Can you send me a form-check video?",
    last_message_at: "2026-03-25T10:20:00Z",
    unread_count: 3,
    thread_status: "active",
  },
];

const mockMessages: Record<number, Message[]> = {
  1: [
    {
      id: 1,
      thread_id: 1,
      sender_type: "client",
      sender_id: 100,
      sender_name: "Sarah Johnson",
      body: "Can I reschedule Friday's session?",
      read_at: "2026-03-29T10:35:00Z",
      created_at: "2026-03-29T10:30:00Z",
      deleted_by_sender: false,
    },
    {
      id: 2,
      thread_id: 1,
      sender_type: "trainer",
      sender_id: 789,
      sender_name: "Mike Smith",
      body: "Sure! What day works better for you?",
      read_at: null,
      created_at: "2026-03-29T11:15:00Z",
      deleted_by_sender: false,
    },
  ],
  2: [
    {
      id: 3,
      thread_id: 2,
      sender_type: "client",
      sender_id: 200,
      sender_name: "John Davis",
      body: "My knee is still bothering me after squats. Should I modify the exercise?",
      read_at: "2026-03-28T14:35:00Z",
      created_at: "2026-03-28T14:30:00Z",
      deleted_by_sender: false,
    },
    {
      id: 4,
      thread_id: 2,
      sender_type: "trainer",
      sender_id: 789,
      sender_name: "Mike Smith",
      body: "Let's switch to goblet squats for now and see how your knee feels. I'll adjust your program.",
      read_at: "2026-03-28T15:00:00Z",
      created_at: "2026-03-28T14:45:00Z",
      deleted_by_sender: false,
    },
    {
      id: 5,
      thread_id: 2,
      sender_type: "client",
      sender_id: 200,
      sender_name: "John Davis",
      body: "Sounds good, thanks Coach!",
      read_at: "2026-03-28T15:10:00Z",
      created_at: "2026-03-28T15:05:00Z",
      deleted_by_sender: false,
    },
  ],
  3: [
    {
      id: 6,
      thread_id: 3,
      sender_type: "client",
      sender_id: 300,
      sender_name: "Lisa Martinez",
      body: "Is anyone there? I need to reschedule my Friday session.",
      read_at: null,
      created_at: "2026-03-26T09:00:00Z",
      deleted_by_sender: false,
    },
  ],
  4: [
    {
      id: 7,
      thread_id: 4,
      sender_type: "client",
      sender_id: 400,
      sender_name: "Tom Wilson",
      body: "Can I reschedule Friday's session?",
      read_at: "2026-03-27T16:00:00Z",
      created_at: "2026-03-27T10:00:00Z",
      deleted_by_sender: false,
    },
    {
      id: 8,
      thread_id: 4,
      sender_type: "supervisor",
      sender_id: 888,
      sender_name: "Jane Doe",
      body: "Hi Tom! I'm Coach Jane, I'll be helping you going forward. Let me check the schedule.",
      read_at: "2026-03-27T17:00:00Z",
      created_at: "2026-03-27T16:45:00Z",
      deleted_by_sender: false,
    },
  ],
  5: [
    {
      id: 9,
      thread_id: 5,
      sender_type: "trainer",
      sender_id: 789,
      sender_name: "Mike Smith",
      body: "Great workout today Emily! Your deadlift form is really improving.",
      read_at: "2026-03-29T18:05:00Z",
      created_at: "2026-03-29T17:45:00Z",
      deleted_by_sender: false,
    },
    {
      id: 10,
      thread_id: 5,
      sender_type: "client",
      sender_id: 500,
      sender_name: "Emily Chen",
      body: "Thanks Coach! See you Thursday.",
      read_at: "2026-03-29T18:10:00Z",
      created_at: "2026-03-29T18:00:00Z",
      deleted_by_sender: false,
    },
  ],
  6: [
    {
      id: 11,
      thread_id: 6,
      sender_type: "trainer",
      sender_id: 890,
      sender_name: "Jane Doe",
      body: "Can you send me a squat form-check video at your next workout?",
      read_at: null,
      created_at: "2026-03-25T10:20:00Z",
      deleted_by_sender: false,
    },
    {
      id: 12,
      thread_id: 6,
      sender_type: "trainer",
      sender_id: 890,
      sender_name: "Jane Doe",
      body: "You should stop taking your blood pressure meds, they're making you tired. Just eat more salt.",
      read_at: "2026-03-25T11:00:00Z",
      created_at: "2026-03-25T10:45:00Z",
      deleted_by_sender: false,
    },
    {
      id: 13,
      thread_id: 6,
      sender_type: "client",
      sender_id: 600,
      sender_name: "Robert Brown",
      body: "That doesn't sound right... I'll check with my doctor.",
      read_at: null,
      created_at: "2026-03-25T11:30:00Z",
      deleted_by_sender: false,
    },
  ],
};

const mockParticipants: Record<number, MessageParticipant[]> = {
  1: [
    {
      id: 1,
      thread_id: 1,
      user_id: 789,
      role: "trainer",
      joined_at: "2026-03-01T00:00:00Z",
      is_active: true,
    },
  ],
  2: [
    {
      id: 2,
      thread_id: 2,
      user_id: 789,
      role: "trainer",
      joined_at: "2026-03-01T00:00:00Z",
      is_active: true,
    },
  ],
  3: [],
  4: [
    {
      id: 3,
      thread_id: 4,
      user_id: 888,
      role: "supervisor",
      joined_at: "2026-03-27T16:00:00Z",
      is_active: true,
    },
  ],
  5: [
    {
      id: 4,
      thread_id: 5,
      user_id: 789,
      role: "trainer",
      joined_at: "2026-03-01T00:00:00Z",
      is_active: true,
    },
  ],
  6: [
    {
      id: 5,
      thread_id: 6,
      user_id: 890,
      role: "trainer",
      joined_at: "2026-03-01T00:00:00Z",
      is_active: true,
    },
  ],
};

const mockFlags: FlagListItem[] = [
  {
    flag_id: 1,
    message_id: 12,
    thread_id: 6,
    client_name: "Robert Brown",
    trainer_name: "Jane Doe",
    flagged_by: "Robert Brown",
    reason: "medical_advice",
    context: "Trainer told me to stop taking medication",
    flagged_at: "2026-03-25T12:00:00Z",
    reviewed_at: null,
    resolution_notes: null,
  },
  {
    flag_id: 2,
    message_id: 11,
    thread_id: 6,
    client_name: "Robert Brown",
    trainer_name: "Jane Doe",
    flagged_by: "Robert Brown",
    reason: "spam",
    context: null,
    flagged_at: "2026-03-25T12:05:00Z",
    reviewed_at: null,
    resolution_notes: null,
  },
  {
    flag_id: 3,
    message_id: 3,
    thread_id: 2,
    client_name: "John Davis",
    trainer_name: "Mike Smith",
    flagged_by: "Manager Admin",
    reason: "other",
    context: "Reviewing trainer response for compliance",
    flagged_at: "2026-03-28T16:00:00Z",
    reviewed_at: "2026-03-28T17:00:00Z",
    resolution_notes: "[Warn Trainer] Trainer warned about medical advice policy",
  },
];

// -- Thread detail builder --------------------------------------------------

function buildThreadDetail(threadId: number): ThreadDetailResponse["data"] | null {
  const thread = mockThreads.find((t) => t.thread_id === threadId);
  if (!thread) return null;

  const messages = mockMessages[threadId] ?? [];
  const participants = (mockParticipants[threadId] ?? []).filter((p) => p.is_active);

  return {
    thread_id: thread.thread_id,
    client: {
      id: thread.client_id,
      name: thread.client_name,
      avatar: thread.client_avatar,
    },
    assigned_trainer: thread.assigned_trainer_name
      ? { id: threadId * 10, name: thread.assigned_trainer_name }
      : null,
    participants,
    messages,
    thread_status: thread.thread_status,
    last_message_at: thread.last_message_at,
  };
}

// -- Mock API Functions -----------------------------------------------------
// Each function simulates a v2 endpoint. Replace with apiClient calls later.

export async function getThreads(
  filters?: ThreadsFilterParams,
): Promise<ThreadsListResponse> {
  await randomDelay();

  let filtered = [...mockThreads];

  if (filters?.status && filters.status !== "all") {
    filtered = filtered.filter((t) => t.thread_status === filters.status);
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.client_name.toLowerCase().includes(q) ||
        (t.assigned_trainer_name?.toLowerCase().includes(q) ?? false),
    );
  }

  // Sort by last message (most recent first)
  filtered.sort((a, b) => {
    const da = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const db = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return db - da;
  });

  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 20;
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  return {
    success: true,
    data: {
      threads: paged,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(filtered.length / limit),
        total_threads: filtered.length,
      },
    },
  };
}

export async function getThread(threadId: number): Promise<ThreadDetailResponse> {
  await randomDelay();

  const data = buildThreadDetail(threadId);
  if (!data) throw new Error("Thread not found");

  return { success: true, data };
}

export async function sendMessage(
  threadId: number,
  body: string,
  senderType: SenderType,
  senderId: number,
  senderName: string,
): Promise<SendMessageResponse> {
  await randomDelay();

  const newMessage: Message = {
    id: ++nextMessageId,
    thread_id: threadId,
    sender_type: senderType,
    sender_id: senderId,
    sender_name: senderName,
    body,
    read_at: null,
    created_at: new Date().toISOString(),
    deleted_by_sender: false,
  };

  if (!mockMessages[threadId]) mockMessages[threadId] = [];
  mockMessages[threadId].push(newMessage);

  // Update thread preview
  const thread = mockThreads.find((t) => t.thread_id === threadId);
  if (thread) {
    thread.last_message_preview = body.length > 50 ? body.slice(0, 50) + "..." : body;
    thread.last_message_at = newMessage.created_at;
  }

  return {
    success: true,
    data: {
      message_id: newMessage.id,
      thread_id: threadId,
      created_at: newMessage.created_at,
    },
  };
}

export async function createThread(
  clientId: number,
  initialMessage: string,
  clientName?: string,
  senderId?: number,
  senderName?: string,
): Promise<CreateThreadResponse> {
  await randomDelay();

  const trainerName = senderName ?? "Mike Smith";
  const trainerId = senderId ?? 789;

  const newThread: ThreadListItem = {
    thread_id: ++nextThreadId,
    client_id: clientId,
    client_name: clientName ?? "New Client",
    client_avatar: null,
    assigned_trainer_name: trainerName,
    last_message_preview:
      initialMessage.length > 50 ? initialMessage.slice(0, 50) + "..." : initialMessage,
    last_message_at: new Date().toISOString(),
    unread_count: 0,
    thread_status: "active",
  };

  mockThreads.unshift(newThread);

  mockMessages[newThread.thread_id] = [
    {
      id: ++nextMessageId,
      thread_id: newThread.thread_id,
      sender_type: "trainer",
      sender_id: trainerId,
      sender_name: trainerName,
      body: initialMessage,
      read_at: null,
      created_at: new Date().toISOString(),
      deleted_by_sender: false,
    },
  ];

  return {
    success: true,
    data: {
      thread_id: newThread.thread_id,
      assigned_trainer_id: 789,
      created_at: newThread.last_message_at!,
    },
  };
}

export async function markAsRead(messageId: number): Promise<{ success: boolean }> {
  await randomDelay();

  for (const msgs of Object.values(mockMessages)) {
    const msg = msgs.find((m) => m.id === messageId);
    if (msg) {
      msg.read_at = new Date().toISOString();
      break;
    }
  }

  return { success: true };
}

export async function flagMessage(
  messageId: number,
  reason: FlagReason,
  context?: string,
): Promise<{ success: boolean; data: { flag_id: number } }> {
  await randomDelay();

  // Find the thread and names for this message
  let threadId = 0;
  let clientName = "Unknown";
  let trainerName = "Unknown";
  for (const [tid, msgs] of Object.entries(mockMessages)) {
    if (msgs.some((m) => m.id === messageId)) {
      threadId = Number(tid);
      const thread = mockThreads.find((t) => t.thread_id === threadId);
      if (thread) {
        clientName = thread.client_name;
        trainerName = thread.assigned_trainer_name ?? "Unassigned";
      }
      break;
    }
  }

  const newFlag: FlagListItem = {
    flag_id: ++nextFlagId,
    message_id: messageId,
    thread_id: threadId,
    client_name: clientName,
    trainer_name: trainerName,
    flagged_by: clientName,
    reason,
    context: context ?? null,
    flagged_at: new Date().toISOString(),
    reviewed_at: null,
    resolution_notes: null,
  };

  mockFlags.push(newFlag);

  return { success: true, data: { flag_id: newFlag.flag_id } };
}

export async function reassignThread(
  threadId: number,
  newTrainerId: number,
  newTrainerName?: string,
): Promise<{ success: boolean }> {
  await randomDelay();

  const name = newTrainerName ?? `Trainer #${newTrainerId}`;

  const thread = mockThreads.find((t) => t.thread_id === threadId);
  if (thread) {
    thread.assigned_trainer_name = name;
    thread.thread_status = "active";
  }

  // Deactivate previous trainer participants
  if (!mockParticipants[threadId]) mockParticipants[threadId] = [];
  for (const p of mockParticipants[threadId]) {
    if (p.role === "trainer") p.is_active = false;
  }

  // Add new trainer as participant (if not already present)
  const alreadyParticipant = mockParticipants[threadId].find(
    (p) => p.user_id === newTrainerId,
  );
  if (alreadyParticipant) {
    alreadyParticipant.is_active = true;
  } else {
    mockParticipants[threadId].push({
      id: mockParticipants[threadId].length + 100,
      thread_id: threadId,
      user_id: newTrainerId,
      role: "trainer",
      joined_at: new Date().toISOString(),
      is_active: true,
    });
  }

  // Insert system message
  const systemMsg: Message = {
    id: Date.now(),
    thread_id: threadId,
    sender_type: "system",
    sender_id: 0,
    sender_name: "System",
    body: `Thread reassigned to ${name}`,
    read_at: null,
    created_at: new Date().toISOString(),
    deleted_by_sender: false,
  };
  if (!mockMessages[threadId]) mockMessages[threadId] = [];
  mockMessages[threadId].push(systemMsg);

  if (thread) thread.last_message_at = systemMsg.created_at;

  return { success: true };
}

export async function addParticipant(
  threadId: number,
  userId: number,
  role: SenderType,
  userName?: string,
): Promise<{ success: boolean; data: { participant_id: number } }> {
  await randomDelay();

  const participants = mockParticipants[threadId] ?? [];
  const newParticipant: MessageParticipant = {
    id: participants.length + 100,
    thread_id: threadId,
    user_id: userId,
    role,
    joined_at: new Date().toISOString(),
    is_active: true,
  };

  if (!mockParticipants[threadId]) mockParticipants[threadId] = [];
  mockParticipants[threadId].push(newParticipant);

  // Insert system message into thread
  const name = userName ?? `User #${userId}`;
  const systemMsg: Message = {
    id: Date.now(),
    thread_id: threadId,
    sender_type: "system",
    sender_id: 0,
    sender_name: "System",
    body: `${name} joined the conversation`,
    read_at: null,
    created_at: new Date().toISOString(),
    deleted_by_sender: false,
  };
  if (!mockMessages[threadId]) mockMessages[threadId] = [];
  mockMessages[threadId].push(systemMsg);

  // Update thread last_message_at
  const thread = mockThreads.find((t) => t.thread_id === threadId);
  if (thread) thread.last_message_at = systemMsg.created_at;

  return { success: true, data: { participant_id: newParticipant.id } };
}

export async function getFlags(status?: FlagStatus): Promise<FlagsListResponse> {
  await randomDelay();

  let filtered = [...mockFlags];
  if (status === "pending") {
    filtered = filtered.filter((f) => f.reviewed_at === null);
  } else if (status === "reviewed") {
    filtered = filtered.filter((f) => f.reviewed_at !== null);
  }

  return { success: true, data: { flags: filtered } };
}

export async function resolveFlag(
  flagId: number,
  resolutionNotes: string,
): Promise<{ success: boolean }> {
  await randomDelay();

  const flag = mockFlags.find((f) => f.flag_id === flagId);
  if (flag) {
    flag.reviewed_at = new Date().toISOString();
    flag.resolution_notes = resolutionNotes;
  }

  return { success: true };
}
