// ---------------------------------------------------------------------------
// MSG Phase 1 — Messaging Types
// Matches v2 API contracts from MSG_Project_Specification_v1_0_1
// ---------------------------------------------------------------------------

// -- Enums / Unions ---------------------------------------------------------

export type ThreadStatus = "active" | "orphaned" | "escalated";

export type SenderType = "trainer" | "client" | "supervisor" | "admin" | "system";

export type FlagReason =
  | "inappropriate_content"
  | "medical_advice"
  | "harassment"
  | "spam"
  | "other";

export type EscalationReason =
  | "trainer_deactivated"
  | "trainer_unassigned"
  | "manual_reassignment"
  | "no_response_72h";

export type FlagStatus = "pending" | "reviewed";

export type InboxTab = "conversations" | "flagged";

// -- Core Models ------------------------------------------------------------

export interface MessageThread {
  id: number;
  gym_id: number;
  client_id: number;
  assigned_trainer_id: number | null;
  escalation_user_id: number | null;
  thread_status: ThreadStatus;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
}

export interface Message {
  id: number;
  thread_id: number;
  sender_type: SenderType;
  sender_id: number;
  sender_name: string;
  body: string;
  read_at: string | null;
  created_at: string;
  deleted_by_sender: boolean;
}

export interface MessageParticipant {
  id: number;
  thread_id: number;
  user_id: number;
  role: SenderType;
  joined_at: string;
  is_active: boolean;
}

export interface MessageFlag {
  id: number;
  message_id: number;
  thread_id: number;
  flagged_by_type: SenderType;
  flagged_by_id: number;
  reason: FlagReason;
  context: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by_manager_id: number | null;
  resolution_notes: string | null;
}

export interface ThreadEscalation {
  id: number;
  thread_id: number;
  from_trainer_id: number | null;
  to_user_id: number;
  reason: EscalationReason;
  escalated_at: string;
}

// -- List / Summary Items ---------------------------------------------------

export interface ThreadListItem {
  thread_id: number;
  client_id: number;
  client_name: string;
  client_avatar: string | null;
  assigned_trainer_name: string | null;
  last_message_preview: string | null;
  last_message_at: string | null;
  unread_count: number;
  thread_status: ThreadStatus;
}

export interface FlagListItem {
  flag_id: number;
  message_id: number;
  thread_id: number;
  client_name: string;
  trainer_name: string;
  flagged_by: string;
  reason: FlagReason;
  context: string | null;
  flagged_at: string;
  reviewed_at: string | null;
  resolution_notes: string | null;
}

// -- API Response Wrappers --------------------------------------------------

export interface ThreadsListResponse {
  success?: boolean;
  data: {
    threads: ThreadListItem[];
    pagination: {
      current_page: number;
      total_pages: number;
      total_threads: number;
    };
  };
}

export interface ThreadDetailResponse {
  success?: boolean;
  data: {
    thread_id: number;
    client: { id: number; name: string; avatar: string | null };
    assigned_trainer: { id: number; name: string } | null;
    participants: MessageParticipant[];
    messages: Message[];
    thread_status: ThreadStatus;
    last_message_at: string | null;
  };
}

export interface FlagsListResponse {
  success?: boolean;
  data: {
    flags: FlagListItem[];
  };
}

export interface CreateThreadResponse {
  success?: boolean;
  data: {
    thread_id: number;
    assigned_trainer_id: number | null;
    created_at: string;
  };
}

export interface SendMessageResponse {
  success?: boolean;
  data: {
    message_id: number;
    thread_id: number;
    created_at: string;
  };
}

// -- Request Payloads -------------------------------------------------------

export interface CreateThreadPayload {
  client_id: number;
  initial_message: string;
}

export interface SendMessagePayload {
  thread_id: number;
  body: string;
}

export interface FlagMessagePayload {
  message_id: number;
  reason: FlagReason;
  context?: string;
}

export interface ReassignThreadPayload {
  thread_id: number;
  new_trainer_id: number;
  reason?: string;
  notify_client: boolean;
}

export interface AddParticipantPayload {
  thread_id: number;
  user_id: number;
  role: SenderType;
}

export interface ResolveFlagPayload {
  reviewed_at: string;
  resolution_notes: string;
}

// -- Filter params ----------------------------------------------------------

export interface ThreadsFilterParams {
  role?: SenderType;
  status?: ThreadStatus | "all";
  search?: string;
  page?: number;
  limit?: number;
}
