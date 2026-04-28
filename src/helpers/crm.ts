import type { CrmModule, ExternalItem, SettingsCheckboxDef } from "@/types/crm";

export const MODULE_LABELS: Record<CrmModule, string> = {
  groups: "Group",
  users: "User",
  profiles: "Profile",
  events: "Event",
};

export const MODULE_LABELS_PLURAL: Record<CrmModule, string> = {
  groups: "Groups",
  users: "Users",
  profiles: "Profiles",
  events: "Events",
};

export const GYM_CHECKBOXES: SettingsCheckboxDef[] = [
  { name: "Users", value: "users" },
  { name: "Profiles", value: "profiles" },
  { name: "Events", value: "events" },
];

export const ENTERPRISE_CHECKBOXES: SettingsCheckboxDef[] = [
  { name: "Groups", value: "groups" },
  { name: "Users", value: "users" },
  { name: "Profiles", value: "profiles" },
  { name: "Events", value: "events" },
];

export const ACTIVITY_TYPE_OPTIONS = [
  { value: "", label: "All Types" },
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
];

export function formatSyncDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "Sync has not happened yet";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "Sync has not happened yet";
  return `Last Sync Started: ${d.toLocaleDateString("en-US")} ${d.toLocaleTimeString("en-US")}`;
}

export function getExternalDisplayName(item: {
  name?: string;
  first_name?: string;
  last_name?: string;
  title?: string;
}): string {
  if (item.name) return item.name;
  if (item.first_name || item.last_name) {
    return [item.first_name, item.last_name].filter(Boolean).join(" ");
  }
  return item.title || "—";
}

/** Best-effort group label from CRM externals `single` (varies by integration). */
export function extractGroupNameFromCrmSingle(s: Record<string, unknown>): string {
  const direct =
    s.name ??
    s.group_name ??
    s.title ??
    s.label ??
    s.class_name ??
    s.GroupName ??
    s.classTitle;
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  if (typeof direct === "number" && Number.isFinite(direct)) return String(direct);

  const nested = s.group ?? s.data ?? s.record;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    const inner = extractGroupNameFromCrmSingle(nested as Record<string, unknown>);
    if (inner) return inner;
  }

  const combined = getExternalDisplayName(
    s as Parameters<typeof getExternalDisplayName>[0],
  );
  return combined === "—" ? "" : combined;
}

export function isEnterpriseOnlyModule(module: CrmModule): boolean {
  return module === "groups" || module === "events";
}

/** Row title for the “create from CRM” picker (users prefer first+last name). */
export function crmPickerRowLabel(module: CrmModule, row: ExternalItem): string {
  if (module === "users") {
    const t = `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim();
    return t || getExternalDisplayName(row);
  }
  return getExternalDisplayName(row);
}

export function isNonEmptyRecordObject(s: Record<string, unknown> | null): boolean {
  return s != null && typeof s === "object" && Object.keys(s).length > 0;
}

export const CRM_TABLE_PAGE_SIZES = [10, 20, 50] as const;

export function crmActivityDefaultDateFrom(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

export function crmActivityDefaultDateTo(): string {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeCrmProfileGender(value: unknown): string {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase();
  if (raw === "male" || raw === "m") return "Male";
  if (raw === "female" || raw === "f") return "Female";
  return "Male";
}

export function normalizeCrmProfileBirthday(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const iso = raw.includes("T") ? raw.split("T")[0] : raw.split(" ")[0];
  const parts = iso.split("-");
  if (parts.length !== 3) return "";
  return iso;
}

/** Best-effort profile id from create-profile / CRM create responses. */
export function extractCreatedProfileIdFromCrmApi(raw: any): number | null {
  const id = raw?.data?.data?.id ?? raw?.data?.id ?? raw?.id ?? raw?.profile_id ?? null;
  const normalized = Number(id);
  return Number.isFinite(normalized) && normalized > 0 ? normalized : null;
}
