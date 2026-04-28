import type { ReactNode } from "react";

// ── Report filter UI constants ────────────────────────────────────────────────

export const REPORT_FILTER_GENDER_OPTIONS = ["Male", "Female"] as const;

/** Ages 18–120 for report filter dropdowns. */
export const REPORT_FILTER_AGE_OPTIONS: readonly number[] = Array.from(
  { length: 103 },
  (_, i) => 18 + i,
);

// ── Report Type Schema ──────────────────────────────────────────────────────

export interface AnalyticFilterConfig {
  label: string;
  key: string;
  type: "select" | "multiselect" | "date" | "number";
  /** Array of values, or a URL string (e.g. "/account-metrics?type=analytic") */
  options?: number[] | string[] | string;
  required?: boolean;
}

export interface AnalyticField {
  key: string;
  label: string;
  /** API returns "string", "integer", "percent", "date", "array" etc. */
  type: string;
  left?: boolean;
  sort_key?: string;
  /** API returns the string "true", not boolean true */
  default_sort?: boolean | string;
  /** API returns the string "true", not boolean true */
  graph?: boolean | string;
  roleHide?: string;
}

export interface AnalyticReportType {
  id: number;
  name: string;
  category: string;
  key: string;
  /** API returns an array of filter configs */
  filters: AnalyticFilterConfig[];
  fields: AnalyticField[];
}

// ── Saved Report (GET /analytic/report/:id) ────────────────────────────────
// Filter values are FLAT on the data object, not nested in a `report` key.

export interface AnalyticReport {
  id: number;
  name: string;
  description: string | null;
  created_by: { id: number; first_name: string; last_name: string };
  report_date: string;
  /** ISO datetime string */
  date_start: string | null;
  /** ISO datetime string */
  date_end: string | null;
  created_at: string;
  updated_at: string;
  type: AnalyticReportType;
  // Flat filter values
  metric_id: number | null;
  age_from: number | null;
  age_to: number | null;
  gender: string | null;
  event_type?: string | null;
  task_type?: string | null;
  forms?: number[];
  groups: number[];
  users: number[];
}

// ── POST body filters (nested `report` object when creating/running) ──────────

export interface AnalyticReportFilters {
  name?: string;
  description?: string | null;
  metric_id?: number | null;
  age_from?: number | null;
  age_to?: number | null;
  gender?: string | null;
  report_date?: string;
  event_type?: string | null;
  date_start?: string;
  date_end?: string;
  task_type?: string | null;
  forms?: number[];
}

export interface AnalyticReportListItem {
  id: number;
  name: string;
  description: string | null;
  report_type?: string;
  report_type_category?: string;
  created_by: { first_name?: string; last_name?: string };
  updated_at: string;
  type_id?: number;
  type?: { id?: number; name: string; category: string };
}

// ── API Response Shapes ───────────────────────────────────────────────────────

export interface AnalyticReportListResponse {
  data: AnalyticReportListItem[];
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    per_page: number;
    to: number;
    total: number;
    sort: string;
    dir: "asc" | "desc";
  };
}

export interface AnalyticReportDetailResponse {
  data: AnalyticReport;
}

export interface AnalyticReportTypesResponse {
  data: AnalyticReportType[];
}

export interface AnalyticReportTypeDetailResponse {
  data: AnalyticReportType;
}

// ── Payloads ──────────────────────────────────────────────────────────────────

/** Body sent to POST /analytic/report/filter. page/perPage go as query params. */
export interface AnalyticRunReportPayload {
  report: AnalyticReportFilters;
  groups: number[];
  users: number[];
  type_id: number;
  sortBy?: Array<{ name: string; dir: "asc" | "desc" }>;
}

export interface AnalyticRunReportOptions {
  page?: number;
  perPage?: number;
}

export interface AnalyticSaveReportPayload {
  report: AnalyticReportFilters;
  groups: number[];
  users: number[];
  type_id: number;
}

// ── Results ───────────────────────────────────────────────────────────────────

export interface AnalyticResultRow {
  profile?: string | null;
  user_name?: string | null;
  group_name?: string | null;
  group?: string | null;
  [key: string]: unknown;
}

export interface AnalyticRunReportResponse {
  data: AnalyticResultRow[];
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    /** API returns this as a string, e.g. "10" */
    per_page: number | string;
    to: number;
    total: number;
  };
}

// ── Sort ──────────────────────────────────────────────────────────────────────

export type AnalyticReportSortField =
  | "name"
  | "report_type"
  | "category"
  | "updated_at";

// ── Account Metrics ───────────────────────────────────────────────────────────

export interface AccountAnalyticMetric {
  id: number;
  /** Display name of the metric */
  metric: string;
  pseudonym?: string;
  category?: string;
}

export interface AccountAnalyticMetricsResponse {
  data: AccountAnalyticMetric[];
}

// ── Component Props ───────────────────────────────────────────────────────────

export interface ReportChartProps {
  fields: AnalyticField[];
  rows: AnalyticResultRow[];
}

export interface ReportBuilderProps {
  reportType: AnalyticReportType;
  /** Pre-populated from a saved report. When provided, save = update. */
  initialReport?: AnalyticReport;
}

export interface ReportFiltersProps {
  reportType: AnalyticReportType;
  filters: ReportFilterState;
  onChange: (filters: ReportFilterState) => void;
}

export interface ReportFilterFieldProps {
  label: string;
  children: ReactNode;
}

export interface ReportResultsProps {
  fields: AnalyticField[];
  rows: AnalyticResultRow[];
  isLoading: boolean;
  hasRun: boolean;
  isError?: boolean;
  errorMessage?: string;
  total: number;
  from: number;
  to: number;
  page: number;
  totalPages: number;
  perPage: number;
  sortField: string;
  sortDir: "asc" | "desc";
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  onSort: (field: string) => void;
  onRetry?: () => void;
}

export interface ReportTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface SaveReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "save" | "update";
  defaultName?: string;
  defaultDescription?: string | null;
  isSaving: boolean;
  onConfirm: (name: string, description: string) => void;
}

// ── Page param types ─────────────────────────────────────────────────────────

export interface NewReportPageProps {
  params: Promise<{ typeId: string }>;
}

export interface ReportViewPageProps {
  params: Promise<{ id: string }>;
}

// ── Internal filter state (UI) ────────────────────────────────────────────────

export interface ReportFilterState {
  date_start: string; // YYYY-MM-DD (input format)
  date_end: string; // YYYY-MM-DD (input format)
  metric_id: string;
  age_from: string;
  age_to: string;
  gender: string;
  event_type: string;
  task_type: string;
  forms: number[];
  group_id: string; // single-select → sent as groups: [id] or []
  user_id: string; // single-select → sent as users: [id] or []
}
