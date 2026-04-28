// ── Active metrics (category navigation menu) ─────────────────────────────────

export interface ActiveMetricChild {
  metric: string;
  label: string;
  childs?: ActiveMetricChild[];
}

export interface ActiveMetricItem {
  metric: string;
  label: string;
  category: string;
  childs?: ActiveMetricChild[];
}

// ── Graph / table data ─────────────────────────────────────────────────────────

export interface GraphMetricEntry {
  id: number;
  date: string; // MM/DD/YYYY
  result: number | null;
  goal: number | null;
  goal_date?: string | null;
  classification: string | null;
  deviations: { label: string }[];
  value: number | { label: string; value: number | null }[] | null;
}

export interface GraphDataResponse {
  metrics: GraphMetricEntry[];
  label: string;
  goal_label: string;
}

// ── Recent metrics ─────────────────────────────────────────────────────────────

export interface RecentMetricEntry {
  id: number;
  date: string; // MM/DD/YYYY
  result: number | string | null;
  classification: string | null;
  deviations: { label: string }[];
  value: number | { label: string; value: number | null }[] | null;
}

export interface RecentMetricsResponse {
  metrics: RecentMetricEntry[];
  label: string;
  goal_label?: string;
  comparison?: ComparisonEntry[];
}

// ── Comparison ────────────────────────────────────────────────────────────────

export interface ComparisonEntry {
  classification: string;
  measurement_from: number;
  measurement_to: number;
}

// ── Testing form fields (create / update modals) ──────────────────────────────

export interface TestingFieldValue {
  name: string;
  value: string | number | null;
  desc?: string[];
  values?: (string | number)[];
}

export interface TestingFieldGroup {
  group_title: string;
  subtitle?: string;
  img?: string;
  fields: TestingFieldValue[] | Record<string, TestingFieldValue>;
}

export interface TestingFormField {
  name: string;
  label: string;
  type?: "text" | "checkbox" | "time";
  value?: string | number | null;
  img?: string;
  group_title?: string;
  subtitle?: string;
  /** Bilateral (L/R radio group) field definitions */
  fields?: Record<string, TestingFieldValue>;
  /** Checkbox groups */
  groups?: TestingFieldGroup[];
}

// ── Goal form fields ───────────────────────────────────────────────────────────

export interface GoalFormField {
  name: string;
  label: string;
  type?: string;
  value?: string | number | null;
}

// ── Protocol ──────────────────────────────────────────────────────────────────

export interface ProtocolSection {
  title: string;
  body: string | string[] | { header: string[]; rows: string[][] };
  type?: "text" | "list" | "table";
}

export interface ProtocolData {
  metric_id?: number;
  title?: string;
  purpose?: string;
  equipment?: string | string[];
  procedure?: string | string[];
  notes?: string | string[];
  sections?: ProtocolSection[];
  [key: string]: unknown;
}

// ── Metric option (for notes / dropdowns) ────────────────────────────────────

export type MetricOption = {
  title: string;
  metric: string;
  metric_id: number | null;
};

// ── Metrics page sub-component props ──────────────────────────────────────

/** Props for the MetricLineChart sub-component (metrics page) */
export interface MetricLineChartProps {
  entries: GraphMetricEntry[];
  label: string;
  goalLabel: string;
}

/** Props for the MetricFormModal sub-component */
export interface MetricFormModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profileId: number | null;
  metric: string | null;
  category: string | null;
  label: string;
  editingId: number | null;
  onSuccess: () => void;
}

/** Props for the GoalUpdateModal sub-component */
export interface GoalUpdateModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profileId: number | null;
  metric: string | null;
  label: string;
  editingId: number | null;
  onSuccess: () => void;
}

/** Props for the GoalFormModal sub-component */
export interface GoalFormModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profileId: number | null;
  metric: string | null;
  label: string;
  onSuccess: () => void;
}

/** Props for the ProtocolModal sub-component */
export interface ProtocolModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  metric: string | null;
  label: string;
}

/** Props for the DeleteConfirmModal sub-component */
export interface DeleteConfirmModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  count: number;
  onConfirm: () => void;
  isPending: boolean;
}

/** Props for the CalculationSelector sub-component */
export interface CalculationSelectorProps {
  childs: ActiveMetricChild[];
  value: string;
  onChange: (metric: string) => void;
}

// ── Overview page sub-component props ─────────────────────────────────────────

/** Props for the MetricAreaChart sub-component */
export interface MetricAreaChartProps {
  entries: GraphMetricEntry[];
  label: string;
  goalLabel: string;
}

/** Props for the CategoryNav sub-component */
export interface CategoryNavProps {
  menu: ActiveMetricItem[];
  activeCategory: string;
  activeMetricIdx: [number, number];
  onSelect: (
    item: ActiveMetricItem,
    childIdx: number,
    category: string,
    metric: string,
  ) => void;
}

/** Props for the TestingFields sub-component */
export interface TestingFieldsProps {
  fields: TestingFormField[];
  data: Record<string, string>;
  onChange: (key: string, val: string) => void;
  errors: Record<string, string>;
}

/** Props for the GoalFields sub-component */
export interface GoalFieldsProps {
  fields: GoalFormField[];
  data: Record<string, string>;
  onChange: (key: string, val: string) => void;
}

// ── Assessment tabs (GET /profile/:id/assessments) ────────────────────────────

export interface AssessmentItem {
  name: string;
  title: string;
  category?: string;
}

// ── Assessment form — standard input fields ────────────────────────────────────

export interface AssessmentFieldRules {
  type: "integer" | "decimal" | "time";
  min?: number;
  max?: number;
  decimal_places?: number;
}

export interface AssessmentInputField {
  name: string;
  label: string;
  category: string;
  rules?: AssessmentFieldRules;
  value?: string | null;
}

export interface AssessmentInputGroup {
  group_title: string;
  field_list: AssessmentInputField[];
}

// ── Assessment form — checkbox/image/radio fields ──────────────────────────────

export interface AssessmentAnotherField {
  name: string;
  label: string;
  category: string;
  type: "checkbox" | "radio";
  values?: (string | number)[];
  desc?: string[];
  value?: string | null;
}

export interface AssessmentAnotherSubGroup {
  group_title?: string;
  subtitle?: string;
  img?: string;
  fields: AssessmentAnotherField[];
}

export interface AssessmentAnotherGroup {
  group_title: string;
  subcategory: string | boolean;
  groups: AssessmentAnotherSubGroup[];
}

export interface AssessmentFormResponse {
  inputs: AssessmentInputGroup[];
  another: AssessmentAnotherGroup[];
}

// ── Profile metrics (for Update Metrics modal) ────────────────────────────────

export interface ProfileMetricAssessment {
  assessment: string;
  value: string;
}

export interface ProfileMetricItem {
  metric_id: number;
  metric: string;
  is_show: number;
  assessment: ProfileMetricAssessment[];
}

// ── Testing components prop types ─────────────────────────────────────────────

/** Props for AssessmentInputSection */
export interface AssessmentInputSectionProps {
  group: AssessmentInputGroup;
  formData: Record<string, Record<string, string>>;
  errors: Record<string, string>;
  onChange: (category: string, field: string, value: string) => void;
}

/** Props for AssessmentAnotherSection */
export interface AssessmentAnotherSectionProps {
  group: AssessmentAnotherGroup;
  formData: Record<string, Record<string, string>>;
  onChange: (category: string, field: string, value: string) => void;
}

/** Props for UpdateMetricsModal */
export interface UpdateMetricsModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profileId: number | null;
  assessment: string | null;
  assessmentTitle: string;
}

// ── Testing list (GET /profile/:id/testings) ──────────────────────────────────

export interface TestingHeaderItem {
  name: string;
  title: string;
}

export interface TestingRow {
  id: number;
  values: Record<string, string | number | null>;
}

export interface TestingTableData {
  header: TestingHeaderItem[];
  rows: TestingRow[];
}

export interface TestingListResponse {
  testing: TestingTableData;
  last_page: number;
}

// ── API response wrappers ─────────────────────────────────────────────────────

export interface ActiveMetricsResponse {
  data: ActiveMetricItem[];
}

export interface GraphDataApiResponse {
  data: GraphDataResponse;
}

export interface RecentMetricsApiResponse {
  data: RecentMetricsResponse;
}

export interface TestingFormFieldsApiResponse {
  data: TestingFormField[];
}

export interface ProtocolApiResponse {
  data: ProtocolData;
}
