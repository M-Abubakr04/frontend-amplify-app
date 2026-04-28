import { inputDateToApi, todayStr } from "@/lib/date-utils";
import type {
  AnalyticField,
  AnalyticFilterConfig,
  AnalyticReport,
  AnalyticResultRow,
  AnalyticRunReportPayload,
  ReportFilterState,
} from "@/types/analytics";

/** YYYY-MM-DD string for today. */
function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** YYYY-MM-DD string for N months ago. */
function monthsAgoInput(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Report types that default to 1 year back. */
const YEAR_BACK_TYPES = new Set([1, 7, 8, 9]);
/** Report types that default to 1 month back. */
const MONTH_BACK_TYPES = new Set([2, 3, 4, 13, 14, 15]);

/** Default filter state. Applies smart date defaults based on report typeId. */
export function defaultFilterState(typeId?: number): ReportFilterState {
  let date_start = "";
  let date_end = "";
  let event_type = "";

  if (typeId != null) {
    date_end = todayInput();
    if (YEAR_BACK_TYPES.has(typeId)) {
      date_start = monthsAgoInput(12);
    } else if (MONTH_BACK_TYPES.has(typeId)) {
      date_start = monthsAgoInput(1);
    }
    // Types 2, 3, 4 default event_type to "Wellness Orientation"
    if ([2, 3, 4].includes(typeId)) {
      event_type = "Wellness Orientation";
    }
  }

  return {
    date_start,
    date_end,
    metric_id: "",
    age_from: "",
    age_to: "",
    gender: "",
    event_type,
    task_type: "",
    forms: [],
    group_id: "",
    user_id: "",
  };
}

/**
 * Populate filter state from a saved report (GET response).
 * Report fields are FLAT on the data object. Dates are ISO strings.
 */
export function filterStateFromReport(report: AnalyticReport): ReportFilterState {
  return {
    // ISO "2025-03-23T00:00:00.000000Z" → "2025-03-23" for <input type="date">
    date_start: report.date_start ? report.date_start.slice(0, 10) : "",
    date_end: report.date_end ? report.date_end.slice(0, 10) : "",
    metric_id: report.metric_id != null ? String(report.metric_id) : "",
    age_from: report.age_from != null ? String(report.age_from) : "",
    age_to: report.age_to != null ? String(report.age_to) : "",
    gender: report.gender ?? "",
    event_type: report.event_type ?? "",
    task_type: report.task_type ?? "",
    forms: report.forms ?? [],
    group_id: report.groups?.[0] != null ? String(report.groups[0]) : "",
    user_id: report.users?.[0] != null ? String(report.users[0]) : "",
  };
}

/**
 * Build the POST body for run/save.
 * page and perPage go as query params (not here).
 *
 * filterConfigs drives which fields appear in the `report` object —
 * only fields whose filter key is present in the report type are included.
 */
export function buildReportPayload(
  state: ReportFilterState,
  typeId: number,
  filterConfigs: AnalyticFilterConfig[] = [],
  extraReport: { name?: string; description?: string | null } = {},
): AnalyticRunReportPayload {
  const hasFilter = (key: string) => filterConfigs.some((f) => f.key === key);

  const report: AnalyticRunReportPayload["report"] = {
    ...extraReport,
    // Convert YYYY-MM-DD (input) → MM/DD/YYYY (API)
    date_start: inputDateToApi(state.date_start) || todayStr(),
    date_end: inputDateToApi(state.date_end) || todayStr(),
  };

  if (hasFilter("metric_id") && state.metric_id)
    report.metric_id = Number(state.metric_id);
  if (hasFilter("age_from"))
    report.age_from = state.age_from ? Number(state.age_from) : null;
  if (hasFilter("age_to")) report.age_to = state.age_to ? Number(state.age_to) : null;
  if (hasFilter("gender") && state.gender) report.gender = state.gender;
  if (hasFilter("forms")) report.forms = state.forms;
  if (hasFilter("event_type") && state.event_type) report.event_type = state.event_type;
  if (hasFilter("task_type") && state.task_type) report.task_type = state.task_type;

  // report_date only for save/update, not for run
  if (extraReport.name != null) {
    report.report_date = todayStr();
  }

  return {
    groups: state.group_id ? [Number(state.group_id)] : [],
    users: state.user_id ? [Number(state.user_id)] : [],
    type_id: typeId,
    report,
  };
}

/**
 * Format a result cell value based on field type.
 * API field types: "string", "integer", "percent", "date", "array", etc.
 */
export function formatFieldValue(value: unknown, type: string): string {
  if (value == null || value === "" || value === "--") return "--";

  switch (type) {
    case "percent":
      return isNaN(Number(value)) ? "--" : `${parseFloat(String(value)).toFixed(2)} %`;

    case "integer":
    case "number":
      return isNaN(Number(value)) ? "--" : String(Math.round(Number(value)));

    case "float":
      return isNaN(Number(value)) ? "--" : parseFloat(String(value)).toFixed(2);

    case "date": {
      const d = new Date(String(value));
      return isNaN(d.getTime()) ? String(value) : d.toISOString().slice(0, 10);
    }

    case "array":
      if (Array.isArray(value)) return value.join(", ") || "--";
      return String(value);

    case "string":
    case "text":
    default:
      return String(value);
  }
}

/**
 * Find the field that should be rendered in the chart (graph: true or "true").
 */
export function getGraphField(fields: AnalyticField[]): AnalyticField | undefined {
  return fields.find((f) => f.graph === true || f.graph === "true");
}

/** Get the primary label for a chart row (profile name, user name, or group). */
export function getRowLabel(row: AnalyticResultRow): string {
  const profile = row.profile;
  const userName = row.user_name;
  const groupName = row.group_name ?? row.group;

  if (profile != null && profile !== "" && profile !== "--") return String(profile);
  if (userName != null && userName !== "" && userName !== "--") return String(userName);
  if (groupName != null && groupName !== "" && groupName !== "--")
    return String(groupName);
  return "—";
}

/** Download a blob from an export response. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
