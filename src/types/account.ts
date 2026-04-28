export interface AccountBoardItem {
  title: string;
  measurement: string;
  value: number;
  filter: string;
}

export interface AccountBoardResponse {
  success: boolean;
  data: AccountBoardItem[];
}

export interface AccountAddress {
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  postCode?: string | null;
  website?: string | null;
}

export interface AccountFileLogo {
  id?: number;
  path?: string;
  thumbnail_path?: string;
  [key: string]: unknown;
}

/** Account details from GET /api/account */
export interface Account {
  id: number;
  company_name?: string;
  phone?: string | null;
  address?: AccountAddress | null;
  primary_color?: string | null;
  service_customer_id?: string | null;
  total_clients?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  support_email?: string | null;
  tmconnect_app_store_url?: string | null;
  tmconnect_google_play_url?: string | null;
  active_profiles?: number | null;
  client_access_required?: boolean;
  measurement_system?: string | null;
  file_logo?: AccountFileLogo | string | null;
  [key: string]: unknown;
}

export interface AccountResponse {
  success: boolean;
  data: Account;
}

export interface MeResponse {
  id: string;
  email?: string;
  name?: string;
}

export interface UpdateUserInfoPayload {
  first_name: string;
  last_name: string;
  email: string;
  password?: string;
  password_check?: string;
}

export interface UpdateAccountPayload {
  company_name?: string;
  phone?: string;
  address?: AccountAddress;
  primary_color?: string;
  file_id?: number | null;
}

// ─── User Privileges ─────────────────────────────────────────────────────────

export interface PrivilegePermission {
  name: string;
  admin: boolean | number;
  supervisor: boolean | number;
  staff: boolean | number;
  [key: string]: unknown;
}

export interface PrivilegeRole {
  name: string;
  title: string;
  permissions: PrivilegePermission[];
}

export interface PrivilegesResponse {
  success: boolean;
  data: PrivilegeRole[];
}

export interface PrivilegePayload {
  role: string;
  permission: string;
}

export interface AccountPrivilegeOption {
  title: string;
  id: string;
}

export const ACCOUNT_PRIVILEGE_OPTIONS: AccountPrivilegeOption[] = [
  { title: "Create New Profiles", id: "create profiles" },
  { title: "Activate Profiles", id: "activate profiles" },
  { title: "Archive Profiles", id: "archive profiles" },
  { title: "Delete Profiles", id: "delete profiles" },
  { title: "Grant Client Access to Profiles", id: "access profiles" },
  { title: "Update Testing Metrics", id: "update testing metrics" },
  { title: "Create Programs", id: "create_programs" },
  { title: "Delete Programs", id: "delete_programs" },
  { title: "Create Workouts", id: "create_workouts" },
  { title: "Delete Workouts", id: "delete_workouts" },
  { title: "Create Exercises", id: "create_exercises" },
  { title: "Delete Exercises", id: "delete_exercises" },
  { title: "Create Forms", id: "create_forms" },
  { title: "Delete Forms", id: "delete_forms" },
];

export const ACCOUNT_PRIVILEGE_ROLE_IDS = ["admin", "supervisor", "staff"] as const;

export type AccountPrivilegeRoleId = (typeof ACCOUNT_PRIVILEGE_ROLE_IDS)[number];

/** Results interpretation textarea validation */
export const ACCOUNT_INTERPRETATION_TEXT_MIN = 20;
export const ACCOUNT_INTERPRETATION_TEXT_MAX = 1500;

// ─── Account Metrics / Measurement ───────────────────────────────────────────

export interface AccountMetricPivot {
  days_between: number;
  is_show: number;
  assessment1?: number;
  assessment2?: number;
  assessment3?: number;
  assessment4?: number;
  assessment5?: number;
  [key: string]: unknown;
}

export interface AccountMetric {
  id: number;
  metric: string;
  category: string;
  pivot: AccountMetricPivot;
}

export interface AccountMetricsResponse {
  success: boolean;
  data: AccountMetric[];
}

export interface UpdateMetricPayload {
  metric_id: number;
  days_between?: number;
  is_show?: number;
  assessment1?: number;
  assessment2?: number;
  assessment3?: number;
  assessment4?: number;
  assessment5?: number;
}

// ─── Account Assessments (Testing column headers) ─────────────────────────────

export interface AccountAssessment {
  assessment1?: string;
  assessment2?: string;
  assessment3?: string;
  assessment4?: string;
  assessment5?: string;
  [key: string]: string | unknown;
}

export interface AccountAssessmentsResponse {
  success: boolean;
  data: AccountAssessment[];
}

// ─── Results Interpretation ───────────────────────────────────────────────────

export interface AccountInterpretation {
  id: number;
  metric: string;
  category: string;
  interpretation: string;
}

export interface AccountInterpretationsResponse {
  success: boolean;
  data: AccountInterpretation[];
}

export interface UpdateInterpretationPayload {
  id: number;
  value: string;
}

// ─── Integrations ─────────────────────────────────────────────────────────────

export interface IntegrationInput {
  name: string;
  type: "checkbox" | "select" | "text";
  title: string;
  value: string | number;
  values?: string[];
}

export interface Integration {
  name: string;
  title: string;
  inputs: IntegrationInput[];
}

export interface IntegrationsResponse {
  success: boolean;
  data: Integration[];
}

export interface IntegrationValuesMap {
  [integrationName: string]: {
    [fieldName: string]: string | number;
  };
}

// ─── Account Info page ────────────────────────────────────────────────────────

export type AccountInfoTabId = "user" | "business";

export interface AccountInfoTabDef {
  id: AccountInfoTabId;
  label: string;
  hidden?: boolean;
}

export const ACCOUNT_INFO_TAB_LABELS: Record<AccountInfoTabId, string> = {
  user: "User Info",
  business: "Business Info",
};

// ─── Account Settings page ────────────────────────────────────────────────────

export type AccountSettingsTabId =
  | "branding"
  | "metrics"
  | "testing"
  | "results"
  | "integrations"
  | "privileges";

export interface AccountSettingsTabDef {
  id: AccountSettingsTabId;
  label: string;
  hidden?: boolean;
}

export const ACCOUNT_SETTINGS_TAB_LABELS: Record<AccountSettingsTabId, string> = {
  branding: "Branding",
  metrics: "Metrics",
  testing: "Testing",
  results: "Results",
  integrations: "Integrations",
  privileges: "Privileges",
};

/** Tabs whose body renders inside the padded white card (vs full-width data tabs). */
export const ACCOUNT_SETTINGS_CARD_CONTENT_TABS: AccountSettingsTabId[] = [
  "branding",
  "integrations",
];

// ─── Testing management tab (metrics ↔ assessments matrix) ─────────────────

export const ACCOUNT_ASSESSMENT_KEYS = [
  "assessment1",
  "assessment2",
  "assessment3",
  "assessment4",
  "assessment5",
] as const;

export type AccountAssessmentKey = (typeof ACCOUNT_ASSESSMENT_KEYS)[number];

export const ACCOUNT_ASSESSMENT_DEFAULT_TITLES: AccountAssessment = {
  assessment1: "Test 1",
  assessment2: "Test 2",
  assessment3: "Test 3",
  assessment4: "Test 4",
  assessment5: "Test 5",
};
