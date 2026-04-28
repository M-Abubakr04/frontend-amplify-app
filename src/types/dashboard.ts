import type { CalendarEvent } from "@/types/events";

export interface DashboardTasksListParams {
  page?: number;
  limit?: number;
  sort_field?: string;
  sort_direction?: "asc" | "desc";
  date_from?: string;
  date_to?: string;
  is_completed?: number | null;
  types?: string[];
  user_ids?: number[];
  search?: string;
}

export interface DashboardEventsListParams {
  page?: number;
  limit?: number;
  sort_field?: string;
  sort_direction?: "asc" | "desc";
  date_from?: string;
  date_to?: string;
  is_completed?: number | null;
  user_ids?: number[];
}

export interface DashboardTasksStatistics {
  opened?: number;
  closed?: number;
  [key: string]: unknown;
}

export interface DashboardTasksStatisticsResponse {
  opened?: number;
  closed?: number;
  [key: string]: unknown;
}

export interface DashboardEventsStatistics {
  opened?: number;
  closed?: number;
  [key: string]: unknown;
}

export interface DashboardEventsStatisticsResponse {
  opened?: number;
  closed?: number;
  [key: string]: unknown;
}

// ─── Page-level UI types ───────────────────────────────────────────────────────

export type TasksOpenFilter = "type" | "status" | "date" | null;

// ─── Sub-component prop types ─────────────────────────────────────────────────

export interface DashboardStatCardsProps {
  tsData: Record<string, unknown>;
  esData: Record<string, unknown>;
  isLoading?: boolean;
}

export interface DashboardTasksPanelProps {
  accountId: number | null;
  weekRange: { from: string; to: string };
  userIds?: number[];
}

export interface DashboardEventsPanelProps {
  accountId: number | null;
  weekRange: { from: string; to: string };
  todayRange: { from: string; to: string };
  userIds?: number[];
}

export const DASHBOARD_EVENTS_AGENDA_PAGE_SIZE = 10;

export const DASHBOARD_CALENDAR_HOUR_INDICES: readonly number[] = Array.from(
  { length: 24 },
  (_, i) => i,
);

export interface DashboardCalendarTimeGridProps {
  events: CalendarEvent[];
  onComplete: (id: number) => void;
  onEdit: (id: number) => void;
  completingId: number | null;
}

export type DashboardTasksPanelOpenFilter = "status" | "type" | null;
