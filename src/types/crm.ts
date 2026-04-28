// ─── CRM List / Single ───────────────────────────────────────────────────────

export interface CrmItem {
  id: number;
  title: string;
  name: string;
  is_enabled: boolean;
  is_activated: boolean;
  is_sales_module_enabled?: boolean;
  [key: string]: unknown;
}

export interface CrmListResponse {
  list: CrmItem[];
}

export interface CrmLimits {
  today: number;
  day_max: number;
}

export interface CrmSyncTimestamp {
  sync_started_at: string | null;
}

export interface CrmSyncs {
  groups?: CrmSyncTimestamp;
  users?: CrmSyncTimestamp;
  profiles?: CrmSyncTimestamp;
  events?: CrmSyncTimestamp;
}

export interface CrmActivation {
  link?: string;
  code?: string;
}

export interface CrmSingle {
  id: number;
  title: string;
  name: string;
  is_enabled: boolean;
  is_activated: boolean;
  status?: string;
  locations_count?: number;
  last_sync?: string | null;
  limits?: CrmLimits;
  syncs?: CrmSyncs;
  activation?: CrmActivation;
  [key: string]: unknown;
}

export interface CrmSingleResponse {
  single: CrmSingle;
}

// ─── Deletion Strategy (Settings tab) ────────────────────────────────────────

export interface DeletionMapping {
  sync_type: "groups" | "profiles" | "users" | "events";
  enabled: boolean;
}

export interface DeletionStrategy {
  is_delete_records: boolean;
  mappings: DeletionMapping[];
}

export interface DeletionStrategyResponse {
  list: DeletionStrategy;
}

export interface DeletionStrategyPayload {
  is_delete_records: boolean;
  mappings: DeletionMapping[];
}

// ─── Sync Settings ───────────────────────────────────────────────────────────

export interface SyncSettings {
  is_sync_polling: boolean;
  is_sync_pushing: boolean;
  is_inbound_create: boolean;
  is_inbound_update: boolean;
  is_outbound_create: boolean;
  is_outbound_update: boolean;
  [key: string]: unknown;
}

export interface SyncSettingsResponse {
  list: SyncSettings;
}

// ─── Field Mappings ──────────────────────────────────────────────────────────

export interface FieldMapping {
  id?: number;
  name: string;
  crm_field: string;
  is_updates_in_enabled: boolean;
  is_updates_out_enabled: boolean;
  [key: string]: unknown;
}

export interface FieldMappingsResponse {
  list: FieldMapping[];
}

export interface FieldMappingsPayload {
  list: FieldMapping[];
}

// ─── Mappings ────────────────────────────────────────────────────────────────

export interface MappingInternal {
  text: string;
  id?: number;
}

export interface MappingExternal {
  text: string;
  id?: string | number;
}

export interface MappingItem {
  id: number;
  internal: MappingInternal;
  external: MappingExternal;
  internal_text?: string;
  external_text?: string;
  sync_at: string | null;
  [key: string]: unknown;
}

export interface MappingsPagination {
  page: number;
  limit: number;
  last_page: number;
  total?: number;
}

export interface MappingsResponse {
  list: MappingItem[];
  pagination: MappingsPagination;
}

export interface AddMappingPayload {
  internal_id: number | string | null;
  external_id: string;
}

// ─── Externals (CRM-side entities) ───────────────────────────────────────────

export interface ExternalItem {
  id: string | number;
  name?: string;
  first_name?: string;
  last_name?: string;
  title?: string;
  is_mapped: boolean;
  [key: string]: unknown;
}

export interface ExternalsResponse {
  list: ExternalItem[];
  pagination?: MappingsPagination;
}

// ─── Activity Logs ───────────────────────────────────────────────────────────

export interface LogItem {
  id: number;
  created_at: string;
  type: string;
  sync_type: string;
  action: string;
  user: string;
  [key: string]: unknown;
}

export interface LogsPagination {
  page: number;
  limit: number;
  last_page: number;
  total?: number;
}

export interface LogsResponse {
  list: LogItem[];
  pagination: LogsPagination;
}

export interface LogSingleResponse {
  single: {
    records: unknown[];
    [key: string]: unknown;
  };
}

// ─── Activity Filters ────────────────────────────────────────────────────────

export interface ActivityParams {
  page: number;
  limit: number;
  search?: string;
  type?: string;
  date_from?: string;
  date_to?: string;
}

// ─── CRM Module type ─────────────────────────────────────────────────────────

export type CrmModule = "groups" | "users" | "profiles" | "events";

/** After “Continue” from list-page CRM picker; used to prefill create forms + POST mapping on success */
export interface CrmCreateBridgeContext {
  accountId: number;
  crmId: number;
  /** v2 URL segment: CRM slug (`name`) or numeric `id` */
  crmIdentifier: string | number;
  externalId: string;
  single: Record<string, unknown>;
}

export interface CreateFromCrmPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crm: CrmItem;
  accountId: number;
  module: CrmModule;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  /** Called with mapped CRM “single” + ids; parent navigates or opens create UI */
  onContinue: (ctx: CrmCreateBridgeContext) => void;
}

// ─── Connect Page Tabs ───────────────────────────────────────────────────────

export type CrmConnectTabId = "connections" | "settings" | "activity" | "limits";

export interface CrmConnectTabDef {
  id: CrmConnectTabId;
  label: string;
}

export const CRM_CONNECT_TABS: CrmConnectTabDef[] = [
  { id: "connections", label: "Connections" },
  { id: "settings", label: "Settings" },
  { id: "activity", label: "Activity" },
  { id: "limits", label: "Limits" },
];

// ─── Module Page Tabs ────────────────────────────────────────────────────────

export type CrmModuleTabId = "sync" | "fields" | "mappings";

export interface CrmModuleTabDef {
  id: CrmModuleTabId;
  label: string;
}

export const CRM_MODULE_TABS: CrmModuleTabDef[] = [
  { id: "sync", label: "Sync" },
  { id: "fields", label: "Fields" },
  { id: "mappings", label: "Mappings" },
];

// ─── Component Props ─────────────────────────────────────────────────────────

export interface CrmConnectionsTabProps {
  crm: CrmItem;
  accountId: number;
}

export interface CrmSettingsTabProps {
  accountId: number;
  plan: string | null;
}

export interface CrmActivityTabProps {
  crm: CrmItem;
  accountId: number;
}

export interface CrmLimitsTabProps {
  crm: CrmItem;
  accountId: number;
}

export interface DeactivateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crm: CrmItem;
  accountId: number;
}

export interface ActivityLogModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logId: number | null;
  crm: CrmItem;
  accountId: number;
}

export interface CrmSyncTabProps {
  crm: CrmItem;
  accountId: number;
  module: CrmModule;
  moduleLabel: string;
}

export interface CrmFieldsTabProps {
  crm: CrmItem;
  accountId: number;
  module: CrmModule;
  moduleLabel: string;
}

export interface CrmMappingsTabProps {
  crm: CrmItem;
  accountId: number;
  module: CrmModule;
  moduleLabel: string;
  crmData: CrmSingle | null;
  onRefreshCrmData: () => void;
}

export interface AddMappingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crm: CrmItem;
  accountId: number;
  module: CrmModule;
  moduleLabel: string;
  onSuccess: () => void;
}

export interface CrmExternalMappingDropdownOption {
  id: string | number;
  label: string;
}

export interface MappingSearchableDropdownProps {
  options: CrmExternalMappingDropdownOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder: string;
  loading: boolean;
  searchValue: string;
  onSearchChange: (v: string) => void;
}

export interface CreateProfilesFromCrmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crm: CrmItem;
  accountId: number;
  onSuccess: () => void;
}

export interface CrmProfileOption {
  id: string | number;
  label: string;
  first_name?: string;
  last_name?: string;
}

/** Multi-select sentinel for “all profiles” in create-from-CRM flow */
export const CRM_CREATE_PROFILES_ALL_OPTION_ID = 0;

export interface CrmSyncSettingsRowDef {
  key: keyof SyncSettings;
  title: string;
  description: string;
  disabled?: boolean;
  tooltip?: string;
}

// ─── Settings Checkbox config ────────────────────────────────────────────────

export interface SettingsCheckboxDef {
  name: string;
  value: DeletionMapping["sync_type"];
}
