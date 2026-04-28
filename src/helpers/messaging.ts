import type { ThreadStatus } from "@/types/messaging";

// TODO: Replace with user lookup from API when available.
export const MOCK_USER_NAMES: Record<number, string> = {
  789: "Mike Smith",
  888: "Jane Doe (Supervisor)",
  890: "Jane Doe",
  891: "Alex Johnson",
  892: "Chris Lee",
  893: "Pat Rivera",
};

export function getUserName(userId: number): string {
  return MOCK_USER_NAMES[userId] ?? `User #${userId}`;
}

export function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHrs = Math.floor(diffMs / 3_600_000);

  // Use calendar days for "Yesterday" label (not elapsed 24h periods)
  const dateDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const calendarDays = Math.round((today.getTime() - dateDay.getTime()) / 86_400_000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHrs < 24 && calendarDays === 0) return `${diffHrs}h ago`;
  if (calendarDays === 1) return "Yesterday";
  if (calendarDays < 7) return `${calendarDays}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function threadStatusColor(status: ThreadStatus): string {
  switch (status) {
    case "active":
      return "bg-emerald-500";
    case "escalated":
      return "bg-amber-500";
    case "orphaned":
      return "bg-rose-500";
    default:
      return "bg-slate-400";
  }
}

export function threadStatusBadgeClasses(status: ThreadStatus): string {
  switch (status) {
    case "active":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10";
    case "escalated":
      return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10";
    case "orphaned":
      return "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/10";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export function threadStatusLabel(status: ThreadStatus): string {
  switch (status) {
    case "active":
      return "Active";
    case "escalated":
      return "Escalated";
    case "orphaned":
      return "Unassigned";
    default:
      return status;
  }
}

export function escalationReasonLabel(reason: string): string {
  switch (reason) {
    case "trainer_deactivated":
      return "Trainer deactivated";
    case "trainer_unassigned":
      return "Trainer unassigned";
    case "manual_reassignment":
      return "Manual reassignment";
    case "no_response_72h":
      return "No response for 72 hours";
    default:
      return reason;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}
