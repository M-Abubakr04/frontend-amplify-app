import {
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import type { CalendarEvent } from "@/types/events";

// ─── Date helpers ──────────────────────────────────────────────────────────────

/**
 * Format a local Date to UTC `YYYY-MM-DD HH:mm:ss` — the format the API expects.
 * Mirrors the old app's: moment(date).utc().format("YYYY-MM-DD HH:mm:ss")
 */
function toApiDateTimeUtc(d: Date): string {
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dy = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const s = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}-${mo}-${dy} ${h}:${mi}:${s}`;
}

/**
 * This week's Sunday–Saturday range.
 * Local midnight Sunday → UTC (e.g. UTC+5: Sun 00:00 local = Sat 19:00 UTC)
 * Mirrors: moment().startOf('week') / endOf('week') → .utc().format(…)
 */
export function getDashboardWeekRange(): { from: string; to: string } {
  const today = new Date();

  // Sunday of this week (getDay() = 0 for Sunday)
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());
  sunday.setHours(0, 0, 0, 0);

  // Saturday of this week
  const saturday = new Date(today);
  saturday.setDate(today.getDate() + (6 - today.getDay()));
  saturday.setHours(23, 59, 59, 999);

  return {
    from: toApiDateTimeUtc(sunday),
    to: toApiDateTimeUtc(saturday),
  };
}

/** Today's full day range in UTC `YYYY-MM-DD HH:mm:ss` */
export function getDashboardTodayRange(): { from: string; to: string } {
  const today = new Date();
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const end = new Date(today);
  end.setHours(23, 59, 59, 999);
  return {
    from: toApiDateTimeUtc(start),
    to: toApiDateTimeUtc(end),
  };
}

export function formatDashboardDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDashboardTime(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDayLabel(dateStr: string): string {
  if (!dateStr || dateStr === "unknown") return "Unknown";
  const d = new Date(dateStr + "T00:00:00");
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function groupEventsByDay(
  events: CalendarEvent[],
): { label: string; date: string; items: CalendarEvent[] }[] {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    const key = ev.start_at ? ev.start_at.slice(0, 10) : "unknown";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(ev);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, label: formatDayLabel(date), items }));
}

export function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const part =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return `${part}, ${name}`;
}

export function getTodayLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Convert a YYYY-MM-DD string to a full UTC day range for API calls */
export function dayToRange(dateStr: string): { from: string; to: string } {
  const start = new Date(dateStr + "T00:00:00"); // local midnight
  start.setHours(0, 0, 0, 0);
  const end = new Date(dateStr + "T00:00:00");
  end.setHours(23, 59, 59, 999);
  return {
    from: toApiDateTimeUtc(start),
    to: toApiDateTimeUtc(end),
  };
}

/** Today's YYYY-MM-DD string */
export function todayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Extract HH:mm from an ISO datetime string for display in time grid */
export function extractHourMinute(
  dateStr: string,
): { hour: number; minute: number } | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return { hour: d.getHours(), minute: d.getMinutes() };
}

/** 0–23 hour index → short label for the dashboard calendar time grid. */
export function formatDashboardCalendarHour(h: number): string {
  if (h === 0) return "12 am";
  if (h < 12) return `${h} am`;
  if (h === 12) return "12 pm";
  return `${h - 12} pm`;
}

// ─── Filter constants ──────────────────────────────────────────────────────────

export const DASHBOARD_TASK_TYPES: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Metrics", value: "complete_metric" },
  { label: "Forms", value: "complete_form" },
  { label: "Goals", value: "new_goal" },
  { label: "Contact", value: "contact" },
];

export const DASHBOARD_TASK_STATUS: { label: string; value: number | null }[] = [
  { label: "All", value: null },
  { label: "Open", value: 0 },
  { label: "Completed", value: 1 },
];

// ─── Stat card config ──────────────────────────────────────────────────────────

export interface StatCardConfig {
  label: string;
  icon: LucideIcon;
  gradient: string;
  getValue: (ts: Record<string, unknown>, es: Record<string, unknown>) => number | null;
}

export const STAT_CARD_CONFIGS: StatCardConfig[] = [
  {
    label: "Open Tasks",
    icon: ListChecks,
    gradient: "from-blue-500 to-blue-600 shadow-blue-500/30",
    getValue: (ts) => (ts?.opened as number) ?? null,
  },
  {
    label: "Completed Tasks",
    icon: CheckSquare,
    gradient: "from-emerald-500 to-teal-600 shadow-emerald-500/30",
    getValue: (ts) => (ts?.closed as number) ?? null,
  },
  {
    label: "Open Events",
    icon: CalendarDays,
    gradient: "from-violet-500 to-purple-600 shadow-violet-500/30",
    getValue: (_ts, es) => (es?.opened as number) ?? null,
  },
  {
    label: "Completed Events",
    icon: CheckCircle2,
    gradient: "from-amber-400 to-orange-500 shadow-orange-500/30",
    getValue: (_ts, es) => (es?.closed as number) ?? null,
  },
];
