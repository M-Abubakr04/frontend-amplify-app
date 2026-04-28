/**
 * Centralized date formatting and conversion helpers.
 *
 * API date format:   MM/DD/YYYY
 * Input date format: YYYY-MM-DD  (<input type="date">)
 */

/** Format a date string for display. Returns "—" for null/undefined/invalid. */
export function formatDate(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Convert <input type="date"> YYYY-MM-DD → API MM/DD/YYYY. Returns "" for falsy. */
export function inputDateToApi(val: string | null): string {
  if (!val) return "";
  if (val.includes("-")) {
    const [y, m, d] = val.split("-");
    return `${m}/${d}/${y}`;
  }
  return val;
}

/** Convert API MM/DD/YYYY → <input type="date"> YYYY-MM-DD. Returns "" for falsy. */
export function apiDateToInput(val: string | null): string {
  if (!val) return "";
  if (val.includes("/")) {
    const [m, d, y] = val.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  // Already YYYY-MM-DD or ISO — take only the date part
  return val.slice(0, 10);
}

/** Today's date in API format MM/DD/YYYY. */
export function todayStr(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getFullYear()}`;
}

/** Tomorrow's date in API format MM/DD/YYYY. */
export function tomorrowStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getFullYear()}`;
}

/** Format a YYYY-MM-DD string to short display (e.g. "Mar 14, 2026"). */
export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Format a from–to date range for display. */
export function formatDateRangeLabel(from: string, to: string): string {
  if (!from && !to) return "Date range";
  if (from && to) return `${formatShortDate(from)} – ${formatShortDate(to)}`;
  if (from) return `From ${formatShortDate(from)}`;
  return `To ${formatShortDate(to)}`;
}
