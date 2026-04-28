/**
 * Shared formatting / row parsing for sales pipeline + forecast UIs.
 */
import type {
  SalesForecastItem,
  SalesLeadsKanbanBucketColumn,
  SalesTableRow,
} from "@/types/sales";

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function salesFormatUsd(v: unknown): string {
  if (v == null || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isNaN(n)) return String(v);
  return USD_FORMATTER.format(n);
}

export function salesFormatPlainNumber(v: unknown): string {
  if (v == null || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isNaN(n)) return String(v);
  return String(n);
}

export function salesNotePreviewText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "object" && v != null && "text" in v) {
    const t = (v as { text?: string }).text;
    return typeof t === "string" ? t : "";
  }
  return typeof v === "string" ? v : "";
}

/**
 * Session notes list/card: show ~2.5 words, then ellipsis; full text in UI `Tooltip` when truncated.
 */
export function salesSessionNotesShortPreview(raw: unknown): {
  full: string;
  display: string;
  truncated: boolean;
} {
  const full = salesNotePreviewText(raw).trim();
  if (!full) {
    return { full: "", display: "—", truncated: false };
  }
  const words = full.split(/\s+/).filter(Boolean);
  if (words.length < 3) {
    return { full, display: full, truncated: false };
  }
  const [w0, w1, w2, ...rest] = words;
  const partialLen = Math.max(1, Math.ceil(w2.length * 0.5));
  const partialThird = w2.slice(0, partialLen);
  const needsEllipsis = rest.length > 0 || partialLen < w2.length;
  const display = needsEllipsis ? `${w0} ${w1} ${partialThird}…` : `${w0} ${w1} ${w2}`;
  return { full, display, truncated: display !== full };
}

/** Treat API null, empty string, or literal "null" as no date (NULL). */
export function salesHasNonNullPipelineDate(v: unknown): boolean {
  if (v == null) return false;
  if (typeof v === "string") {
    const t = v.trim();
    if (!t || t.toLowerCase() === "null") return false;
    return true;
  }
  if (typeof v === "number") return !Number.isNaN(v) && v !== 0;
  return false;
}

/** Format a single staff field value (`row.staff` or `row.staff_names`), not merged. */
export function salesStaffFieldValue(raw: unknown): string {
  if (typeof raw === "string") return raw || "—";
  if (raw && typeof raw === "object" && "first_name" in raw) {
    const s = raw as { first_name?: string; last_name?: string };
    const t = `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim();
    return t || "—";
  }
  return raw == null || raw === "" ? "—" : String(raw);
}

export function salesStaffDisplayLabel(row: SalesTableRow): string {
  return salesStaffFieldValue(row.staff_names ?? row.staff);
}

export function salesProfileLinkInfo(
  raw: unknown,
): { id: number; name: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as { id?: number; first_name?: string; last_name?: string };
  if (typeof p.id !== "number") return null;
  const name = `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || "Profile";
  return { id: p.id, name };
}

export function salesProfileIdName(
  row: SalesTableRow,
): { id: number; name: string } | null {
  return salesProfileLinkInfo(row.profile);
}

export function salesStaffIdFromTableRow(row: SalesTableRow): number | undefined {
  const s = row.staff as { id?: number } | undefined;
  return typeof s?.id === "number" ? s.id : undefined;
}

export function salesProfileIdFromTableRow(row: SalesTableRow): number | undefined {
  const p = row.profile as { id?: number } | undefined;
  return typeof p?.id === "number" ? p.id : undefined;
}

/**
 * Lead stage rules (CRM): Purchased → Attended → Scheduled buckets.
 */
export function salesBucketLeadsKanbanColumns(
  rows: SalesTableRow[],
): SalesLeadsKanbanBucketColumn[] {
  const scheduled: SalesTableRow[] = [];
  const attended: SalesTableRow[] = [];
  const purchased: SalesTableRow[] = [];

  for (const row of rows) {
    const scheduledDate = row.scheduled_date;
    const attendedDate = row.attended_date;
    const purchasedDate = row.purchase_date;

    const hasPurchased = salesHasNonNullPipelineDate(purchasedDate);
    const hasAttended = salesHasNonNullPipelineDate(attendedDate);
    const hasScheduled = salesHasNonNullPipelineDate(scheduledDate);

    if (hasPurchased) {
      purchased.push(row);
      continue;
    }
    if (hasAttended) {
      attended.push(row);
      continue;
    }
    if (hasScheduled) {
      scheduled.push(row);
      continue;
    }
  }

  return [
    { id: "scheduled", title: "Scheduled", rows: scheduled },
    { id: "attended", title: "Attended", rows: attended },
    { id: "purchased", title: "Purchased", rows: purchased },
  ];
}

export function salesForecastGoalEditTitle(colLabel: string): string {
  return `Edit ${colLabel}`;
}

export function salesForecastMonthApiRange(
  monthLabel: string,
): { start_date: string; end_date: string } | null {
  const base = new Date(`${monthLabel} 1`);
  if (Number.isNaN(base.getTime())) return null;
  const year = base.getFullYear();
  const month = base.getMonth();
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start_date: fmt(start), end_date: fmt(end) };
}

export function salesForecastUserCellLabel(item: SalesForecastItem): string {
  if (item.user_full_name?.trim()) return item.user_full_name.trim();
  return (
    `${item.user_first_name ?? ""} ${item.user_last_name ?? ""}`.trim() ||
    "Unknown user"
  );
}

/** Comma-separated group names for a forecast row, or em dash when none resolved. */
export function salesForecastGroupNamesDisplay(
  groupIds: number[] | undefined,
  groupIdToName: ReadonlyMap<number, string>,
): string {
  if (!groupIds?.length) return "—";
  const names = groupIds
    .map((id) => groupIdToName.get(id)?.trim())
    .filter((n): n is string => Boolean(n));
  return names.length ? names.join(", ") : "—";
}

export function salesForecastMetricDisplay(v: unknown, money?: boolean): string {
  if (money) return salesFormatUsd(v);
  return v == null || v === "" ? "—" : String(v);
}
