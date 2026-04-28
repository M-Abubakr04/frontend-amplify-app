// ─── Sales module (v2 API, CRM add-on) ─────────────────────────────────────

export type SalesPipelineKind = "leads" | "sessions" | "opportunities";

/** Sent as `sort_direction` on v2 `/sales/*` list and forecast endpoints. */
export type SalesSortDirection = "asc" | "desc";

/** Single state object so asc/desc toggles stay in sync with `sort_field` (legacy web-app parity). */
export interface SalesListSortState {
  field: string;
  direction: SalesSortDirection;
}

export const SALES_LIST_SORT_INITIAL: SalesListSortState = {
  field: "",
  direction: "asc",
};

export type SalesTableRow = Record<string, unknown>;
export type SalesForecastMetricValue = number | null;

export interface SalesForecastMetrics {
  sessions_completed: SalesForecastMetricValue;
  leads_new: SalesForecastMetricValue;
  sales_new: SalesForecastMetricValue;
  sales_resign: SalesForecastMetricValue;
  sales_total: SalesForecastMetricValue;
  leads_goal: SalesForecastMetricValue;
  sales_goal_new: SalesForecastMetricValue;
  sales_goal_resign: SalesForecastMetricValue;
  sessions_goal_completed: SalesForecastMetricValue;
  sales_goal: SalesForecastMetricValue;
}

export interface SalesForecastItem extends SalesForecastMetrics {
  user_id: number;
  user_first_name: string;
  user_last_name: string;
  user_picture: string | null;
  user_full_name: string;
  groups: number[];
}

export interface SalesForecastDataBlock {
  totals?: SalesForecastMetrics;
  items?: SalesForecastItem[];
}

export interface SalesForecastRow extends SalesForecastMetrics {
  month: string;
  _forecast_items: SalesForecastItem[];
}

/** Standard list meta from GET /sales/{leads|sessions|opportunities} */
export interface SalesListMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number;
  to?: number;
}

export interface SalesListApiResponse {
  data: Record<string, unknown>[];
  meta: SalesListMeta;
}

export interface SalesTotalsMetric {
  title: string;
  value: string | number;
}

export interface SalesTotalsApiResponse {
  data: SalesTotalsMetric[];
}

/** Forecast GET returns `data` as an object keyed by month label → totals + items. */
export type SalesForecastApiDataBlock = Record<string, SalesForecastDataBlock>;

export interface SalesForecastApiResponse {
  data: SalesForecastApiDataBlock;
  meta: SalesListMeta;
}

export interface SalesPipelineListParams {
  page: number;
  per_page: number;
  start_date: string;
  end_date: string;
  group: number[];
  staff: number[];
  search: string;
  sort_field: string;
  sort_direction: string;
  profile_status?: number[];
}

export interface SalesForecastListParams {
  page: number;
  per_page: number;
  start_date: string;
  end_date: string;
  group: number[];
  staff: number[];
  sort_field: string;
  sort_direction: string;
  profile?: number[];
}

export interface SalesPageHeaderProps {
  title: string;
  description: string;
}

export interface SalesPipelinePageProps {
  kind: SalesPipelineKind;
  title: string;
  description: string;
  /** When true, show Active / Archived / All profile tabs (sessions list). */
  showProfileStatusTabs?: boolean;
}

export interface SalesForecastPageProps {
  title: string;
  description: string;
}

export interface SalesTotalsSummaryProps {
  items: SalesTotalsMetric[];
  isLoading: boolean;
}

export interface SalesFieldEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Short helper shown under the title (profile-list modal pattern). */
  description?: string;
  initialValue: string;
  placeholder?: string;
  isSaving: boolean;
  onSave: (value: string) => void;
  /** `textarea` = notes; `number` = goals / currency-style amounts (as string). */
  fieldType: "textarea" | "number";
  minValue?: number;
}

// ─── Pipeline table column config (GET /sales/{kind}) ─────────────────────────

export interface SalesPipelineTableColumn {
  key: string;
  label: string;
  sub?: string;
  editable?: "note" | "number";
  money?: boolean;
  isProfile?: boolean;
  isDate?: boolean;
  /** When set, column is sortable; value is sent as `sort_field`. */
  sortField?: string;
}

export const SALES_PIPELINE_LEADS_COLUMNS: SalesPipelineTableColumn[] = [
  { key: "staff_names", label: "Staff", sortField: "staff_names" },
  { key: "profile", label: "Profile", isProfile: true, sortField: "profile" },
  {
    key: "count_checkins",
    label: "Last 30-Day",
    sub: "Check-Ins",
    sortField: "count_checkins",
  },
  {
    key: "scheduled_date",
    label: "Scheduled Date",
    isDate: true,
    sortField: "scheduled_date",
  },
  {
    key: "attended_date",
    label: "Attended Date",
    isDate: true,
    sortField: "attended_date",
  },
  {
    key: "purchase_date",
    label: "Purchased Date",
    isDate: true,
    sortField: "purchase_date",
  },
  { key: "product_name", label: "Product Name", sortField: "product_name" },
  {
    key: "exp_package_amount",
    label: "Amount",
    money: true,
    sortField: "exp_package_amount",
  },
  { key: "lead_note", label: "Lead Note", editable: "note" },
];

export const SALES_PIPELINE_SESSIONS_COLUMNS: SalesPipelineTableColumn[] = [
  { key: "staff", label: "Staff", sortField: "staff_names" },
  { key: "profile", label: "Profile", isProfile: true, sortField: "profile" },
  {
    key: "sessions_goal",
    label: "Sessions Goal",
    editable: "number",
    sortField: "sessions_goal",
  },
  {
    key: "sessions_estimated",
    label: "Sessions Estimated",
    sortField: "sessions_estimated",
  },
  {
    key: "sessions_completed",
    label: "Sessions Completed",
    sortField: "sessions_completed",
  },
  {
    key: "sessions_remaining",
    label: "Sessions Remaining",
    sortField: "sessions_remaining",
  },
  { key: "session_notes", label: "Session Notes", editable: "note" },
];

export const SALES_PIPELINE_OPPORTUNITIES_COLUMNS: SalesPipelineTableColumn[] = [
  { key: "staff_names", label: "Staff", sortField: "staff_names" },
  { key: "profile", label: "Profile", isProfile: true, sortField: "profile" },
  {
    key: "last_session_date",
    label: "Last Session Date",
    isDate: true,
    sortField: "last_session_date",
  },
  {
    key: "count_checkins",
    label: "Last 30-Day",
    sub: "Check-Ins",
    sortField: "count_checkins",
  },
  { key: "package_amount", label: "Amount", money: true, sortField: "package_amount" },
  {
    key: "session_duration",
    label: "Session",
    sub: "Duration",
    sortField: "session_duration",
  },
  {
    key: "sessions_remaining",
    label: "Session",
    sub: "Remaining",
    sortField: "sessions_remaining",
  },
  {
    key: "sessions_completed",
    label: "Session",
    sub: "Completed",
    sortField: "sessions_completed",
  },
  {
    key: "credit_card_status",
    label: "Credit Card Status",
    sortField: "credit_card_status",
  },
  {
    key: "opportunity_status",
    label: "Opportunity Status",
    sortField: "opportunity_status",
  },
  {
    key: "purchase_date",
    label: "Expected",
    sub: "Purchase Date",
    isDate: true,
    sortField: "purchase_date",
  },
  {
    key: "exp_package_amount",
    label: "Expected",
    sub: "Amount",
    money: true,
    editable: "number",
    sortField: "exp_package_amount",
  },
  { key: "opportunity_note", label: "Opportunity Notes", editable: "note" },
];

// ─── Leads kanban (`SalesPipelineKanban`) ─────────────────────────────────────

export type SalesLeadsKanbanColumnId = "scheduled" | "attended" | "purchased";

export interface SalesLeadsKanbanColumnStyles {
  bg: string;
  headerBg: string;
  badge: string;
  border: string;
  empty: string;
}

export const SALES_LEADS_KANBAN_COLUMN_STYLES: Record<
  SalesLeadsKanbanColumnId,
  SalesLeadsKanbanColumnStyles
> = {
  scheduled: {
    bg: "border-blue-200 bg-blue-50",
    headerBg: "border-blue-200 bg-blue-100/60",
    badge: "bg-blue-100 text-blue-700",
    border: "hover:border-blue-300",
    empty: "border-blue-200 bg-blue-50/50",
  },
  attended: {
    bg: "border-amber-200 bg-amber-50",
    headerBg: "border-amber-200 bg-amber-100/60",
    badge: "bg-amber-100 text-amber-700",
    border: "hover:border-amber-300",
    empty: "border-amber-200 bg-amber-50/50",
  },
  purchased: {
    bg: "border-emerald-200 bg-emerald-50",
    headerBg: "border-emerald-200 bg-emerald-100/60",
    badge: "bg-emerald-100 text-emerald-700",
    border: "hover:border-emerald-300",
    empty: "border-emerald-200 bg-emerald-50/50",
  },
};

// ─── Forecast goal editing (grid + table) ────────────────────────────────────

export type SalesForecastEditableGoalField =
  | "leads_goal"
  | "sales_goal_new"
  | "sales_goal_resign"
  | "sessions_goal_completed"
  | "sales_goal";

export interface SalesForecastGoalEditArgs {
  month: string;
  item: SalesForecastItem;
  field: SalesForecastEditableGoalField;
  title: string;
}

/** Row selected in forecast table/grid to show Group / Staff detail below the main table. */
export interface SalesForecastItemSelection {
  month: string;
  item: SalesForecastItem;
}

export function salesForecastItemSelectionKey(s: SalesForecastItemSelection): string {
  return `${s.month}::${s.item.user_id}`;
}

export const SALES_FORECAST_EDITABLE_GOAL_FIELDS = [
  "leads_goal",
  "sales_goal_new",
  "sales_goal_resign",
  "sessions_goal_completed",
  "sales_goal",
] as const satisfies readonly SalesForecastEditableGoalField[];

export const SALES_FORECAST_EDITABLE_GOAL_FIELD_SET = new Set<string>(
  SALES_FORECAST_EDITABLE_GOAL_FIELDS,
);

export const SALES_FORECAST_GRID_COLS = [
  { key: "leads_new", label: "Leads New" },
  { key: "leads_goal", label: "Leads Goals" },
  { key: "sales_new", label: "New Sales", money: true as const },
  { key: "sales_goal_new", label: "Sales Goal New", money: true as const },
  { key: "sessions_completed", label: "Sessions Completed" },
  { key: "sessions_goal_completed", label: "Sessions Goal Completed" },
  { key: "sales_total", label: "Sales Total", money: true as const },
  { key: "sales_goal", label: "Sales Goal", money: true as const },
] as const;

export const SALES_FORECAST_TABLE_COLS = [
  { key: "month", label: "Month", sortField: "month" as const },
  { key: "leads_new", label: "Leads New", sortField: "leads_new" as const },
  { key: "leads_goal", label: "Leads Goals", sortField: "leads_goal" as const },
  {
    key: "sales_new",
    label: "New Sales",
    money: true as const,
    sortField: "sales_new" as const,
  },
  {
    key: "sales_goal_new",
    label: "Sales Goal New",
    money: true as const,
    sortField: "sales_goal_new" as const,
  },
  {
    key: "sales_resign",
    label: "Sales Resign",
    money: true as const,
    sortField: "sales_resign" as const,
  },
  {
    key: "sales_goal_resign",
    label: "Sales Goal Resign",
    money: true as const,
    sortField: "sales_goal_resign" as const,
  },
  {
    key: "sessions_completed",
    label: "Sessions Completed",
    sortField: "sessions_completed" as const,
  },
  {
    key: "sessions_goal_completed",
    label: "Sessions Goal Completed",
    sortField: "sessions_goal_completed" as const,
  },
  {
    key: "sales_total",
    label: "Sales Total",
    money: true as const,
    sortField: "sales_total" as const,
  },
  {
    key: "sales_goal",
    label: "Sales Goal",
    money: true as const,
    sortField: "sales_goal" as const,
  },
] as const;

// ─── Sales view component props ───────────────────────────────────────────────

export interface SalesForecastGridProps {
  rows: SalesForecastRow[];
  onEditGoal?: (args: SalesForecastGoalEditArgs) => void;
  selectedForecastKey?: string | null;
  onForecastItemSelect?: (selection: SalesForecastItemSelection | null) => void;
}

export interface SalesForecastTableProps {
  rows: SalesForecastRow[];
  sortField?: string;
  sortDirection?: SalesSortDirection;
  onSort?: (apiSortField: string) => void;
  onEditGoal?: (args: SalesForecastGoalEditArgs) => void;
  selectedForecastKey?: string | null;
  onForecastItemSelect?: (selection: SalesForecastItemSelection | null) => void;
}

export interface SalesPipelineGridProps {
  kind: SalesPipelineKind;
  rows: SalesTableRow[];
  onEditNote?: (row: SalesTableRow, fieldKey: string, title: string) => void;
  onEditNumber?: (row: SalesTableRow, fieldKey: string, title: string) => void;
}

export interface SalesPipelineTableProps {
  kind: SalesPipelineKind;
  rows: SalesTableRow[];
  isLoading: boolean;
  /** When true, parent handles loading/empty; this component only renders the data table. */
  suppressLoadingEmpty?: boolean;
  onEditNote?: (row: SalesTableRow, fieldKey: string, title: string) => void;
  onEditNumber?: (row: SalesTableRow, fieldKey: string, title: string) => void;
  sortField?: string;
  sortDirection?: SalesSortDirection;
  onSort?: (apiSortField: string) => void;
}

export interface SalesPipelineTableCellProps {
  col: SalesPipelineTableColumn;
  row: SalesTableRow;
  onEditNote?: SalesPipelineTableProps["onEditNote"];
  onEditNumber?: SalesPipelineTableProps["onEditNumber"];
}

export interface SalesPipelineKanbanProps {
  rows: SalesTableRow[];
  onEditNote?: (row: SalesTableRow, fieldKey: string, title: string) => void;
}

/** Internal bucket column for leads kanban (`bucketLeadsRows`) */
export interface SalesLeadsKanbanBucketColumn {
  id: SalesLeadsKanbanColumnId;
  title: string;
  rows: SalesTableRow[];
}

// ─── Sales pipeline / forecast page components ───────────────────────────────

export type SalesPipelineViewMode = "list" | "grid" | "kanban";

export type SalesPipelineEditTarget =
  | { kind: "note"; field: string; title: string; row: SalesTableRow }
  | { kind: "number"; field: string; title: string; row: SalesTableRow };

export interface SalesForecastPageGoalEditTarget {
  month: string;
  userId: number;
  field: SalesForecastEditableGoalField;
  title: string;
  currentValue: string;
}
