/**
 * Sales pipeline (v2) — parity with legacy `public/web-app` Sales module.
 * @see public/web-app/src/app/crud/*.crud.js and Sales/hooks/*
 */

import { inputDateToApi } from "@/lib/date-utils";
import {
  type SalesPipelineKind,
  type SalesPipelineTableColumn,
  SALES_PIPELINE_LEADS_COLUMNS,
  SALES_PIPELINE_OPPORTUNITIES_COLUMNS,
  SALES_PIPELINE_SESSIONS_COLUMNS,
} from "@/types/sales";

/** Default profile / list tab filters (legacy SESSIONS_TABLE_TYPE). */
export const SALES_SESSION_TABLE_STATUS = {
  PRIMARY: 1,
  ACTIVE: 2,
  ARCHIVED: 3,
  DELETED: 4,
  TEMPLATE: 5,
  ALL: 0,
} as const;

/** Notes PATCH `type` field (legacy NOTES_TABLE_TYPE). */
export const SALES_NOTES_TABLE_TYPE = {
  SESSION: 1,
  OPPORTUNITIES: 2,
  LEADS: 3,
} as const;

export const SALES_MONTH_OPTIONS: { value: string; label: string }[] = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

/** Legacy `sendDataToBackend` — month bounds as YYYY-MM-DD for leads/sessions/opportunities lists. */
export function salesMonthRangeParams(
  monthStr: string,
  yearStr: string,
): { start_date: string; end_date: string } {
  const y = Number(yearStr);
  const m = Number(monthStr);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start_date: iso(start), end_date: iso(end) };
}

/** First/last day of range months → API MM/DD/YYYY (GET /sales/forecasts). */
export function salesForecastApiRange(
  startYear: string,
  startMonth: string,
  endYear: string,
  endMonth: string,
): { start_date: string; end_date: string } {
  const sm = startMonth.padStart(2, "0");
  const em = endMonth.padStart(2, "0");
  const startInput = `${startYear}-${sm}-01`;
  const endLast = new Date(Number(endYear), Number(endMonth), 0);
  const endInput = `${endYear}-${em}-${String(endLast.getDate()).padStart(2, "0")}`;
  return {
    start_date: inputDateToApi(startInput),
    end_date: inputDateToApi(endInput),
  };
}

export function salesYearOptions(count = 8, anchorYear?: number): string[] {
  const y = anchorYear ?? new Date().getFullYear();
  const start = Math.min(y, 2020);
  return Array.from({ length: count }, (_, i) => String(start + i));
}

/** API may send `1` / `"1"` for active (legacy); normalize for display. */
export function salesCreditCardStatusLabel(raw: unknown): string {
  if (raw === 1) return "Active";
  if (typeof raw === "string") {
    const t = raw.trim();
    if (t === "1") return "Active";
    return t;
  }
  if (raw == null || raw === "") return "";
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isNaN(n) && n === 1) return "Active";
  return String(raw).trim();
}

/** Pill colors for opportunities “Credit card status” (legacy sales UI). */
export function salesCreditCardStatusBadgeClass(status: string): string {
  const s = status.trim().toLowerCase();
  if (s === "active" || s === "1") return "bg-emerald-100 text-emerald-800";
  if (s === "inactive" || s === "in active") return "bg-slate-100 text-slate-600";
  if (s === "expired" || s === "expire") return "bg-amber-100 text-amber-800";
  if (s === "cancelled" || s === "canceled") return "bg-rose-100 text-rose-800";
  if (s === "pending") return "bg-blue-100 text-blue-800";
  return "bg-slate-100 text-slate-700";
}

export function salesPipelineColumnsFor(
  kind: SalesPipelineKind,
): SalesPipelineTableColumn[] {
  if (kind === "leads") return SALES_PIPELINE_LEADS_COLUMNS;
  if (kind === "sessions") return SALES_PIPELINE_SESSIONS_COLUMNS;
  return SALES_PIPELINE_OPPORTUNITIES_COLUMNS;
}

/** Labels for toolbar sort when table headers are hidden (grid / kanban / mobile). */
export function salesPipelineSortToolbarOptions(kind: SalesPipelineKind): {
  value: string;
  label: string;
}[] {
  return salesPipelineColumnsFor(kind)
    .filter((c): c is SalesPipelineTableColumn & { sortField: string } =>
      Boolean(c.sortField),
    )
    .map((c) => ({
      value: c.sortField,
      label: c.sub ? `${c.label} — ${c.sub}` : c.label,
    }));
}

/** Title-case a snake_case or raw stat key for dashboard-style summary labels. */
export function toDashboardStatLabelCase(value: string): string {
  const normalized = value.replaceAll("_", " ").trim().toLowerCase();
  return normalized.replace(/\b[a-z]/g, (char) => char.toUpperCase());
}
