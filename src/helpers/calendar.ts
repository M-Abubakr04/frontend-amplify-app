import { formatShortDate } from "@/lib/date-utils";

// ─── Constants ────────────────────────────────────────────────────────────────

export const TIME_OPTIONS: string[] = [];
for (let h = 0; h < 24; h++) {
  for (const m of [0, 15, 30, 45]) {
    TIME_OPTIONS.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }
}

// ─── Date / time helpers ──────────────────────────────────────────────────────

export function toYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function toApiUtcDatetime(dateStr: string, timeStr: string): string {
  const full = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  const local = new Date(`${dateStr}T${full}`);
  const y = local.getUTCFullYear();
  const mo = String(local.getUTCMonth() + 1).padStart(2, "0");
  const d = String(local.getUTCDate()).padStart(2, "0");
  const h = String(local.getUTCHours()).padStart(2, "0");
  const mi = String(local.getUTCMinutes()).padStart(2, "0");
  const s = String(local.getUTCSeconds()).padStart(2, "0");
  return `${y}-${mo}-${d} ${h}:${mi}:${s}`;
}

export function toUtcRangeStart(dateStr: string): string {
  return toApiUtcDatetime(dateStr, "00:00:00");
}

export function toUtcRangeEnd(dateStr: string): string {
  return toApiUtcDatetime(dateStr, "23:59:59");
}

export function parseEventDateParts(isoStr: string): {
  date: string;
  time: string;
} {
  if (!isoStr) return { date: "", time: "" };
  const d = new Date(isoStr);
  return {
    date: toYMD(d),
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
  };
}

export function formatTimeLabel(t: string): string {
  const [hStr, m] = t.split(":");
  const h = parseInt(hStr, 10);
  const ampm = h < 12 ? "am" : "pm";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${h12}:${m} ${ampm}`;
}

export function formatDisplayTime(isoStr: string): string {
  if (!isoStr) return "—";
  return new Date(isoStr)
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();
}

export function getWeekRange(d: Date): { from: Date; to: Date } {
  const day = d.getDay();
  const sun = new Date(d);
  sun.setDate(d.getDate() - day);
  const sat = new Date(sun);
  sat.setDate(sun.getDate() + 6);
  return { from: sun, to: sat };
}

export function buildCalendarTitle(
  view: "day" | "week",
  rangeFrom: string,
  rangeTo: string,
): string {
  if (!rangeFrom) return "";
  if (view === "day") {
    return new Date(rangeFrom + "T12:00:00").toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
    });
  }
  const from = new Date(rangeFrom + "T12:00:00");
  const to = new Date(rangeTo + "T12:00:00");
  if (from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) {
    return `${from.toLocaleDateString("en-US", { month: "long" })} ${String(from.getDate()).padStart(2, "0")} – ${String(to.getDate()).padStart(2, "0")}, ${to.getFullYear()}`;
  }
  return `${formatShortDate(rangeFrom)} – ${formatShortDate(rangeTo)}`;
}

export function getDayLabel(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  const isToday = dateStr === toYMD(new Date());
  const dayName = d.toLocaleDateString("en-US", { weekday: "long" });
  const formatted = d.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
  });
  return isToday ? `Today: ${dayName} ${formatted}` : `${dayName} ${formatted}`;
}

// ─── Data extraction helpers ──────────────────────────────────────────────────

export function getPersonName(
  persons: Array<{ first_name: string; last_name: string }> | undefined,
): string {
  if (!persons || persons.length === 0) return "—";
  const p = persons[0];
  return `${p.first_name} ${p.last_name}`.trim() || "—";
}
