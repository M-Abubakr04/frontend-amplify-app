/**
 * Bridges “Create … from CRM” list pages to create flows (legacy web-app parity).
 *
 * Legacy flow (profile-list / user-list / group-list):
 * 1. GET …/crm/{crmId}/externals/{module}?page=1&limit=500&search=… — list unmapped CRM rows
 * 2. GET …/crm/{crmId}/externals/{module}/{externalId} — mapped “single” payload for the form
 * 3. User completes TrainerMetrics create form; on success POST …/crm/{crmId}/mappings/{module}
 *
 * Motionsoft: step (1) is skipped until the user types a search string (legacy behavior).
 */

import type { CrmItem } from "@/types/crm";

export const CRM_PROFILE_CREATE_SESSION_KEY = "tm_crm_profile_create_v1";

export type CrmProfileCreateSessionPayload = {
  accountId: number;
  /** Numeric CRM id when the API provides one; `0` when only a slug identifier exists */
  crmId: number;
  crmIdentifier: string | number;
  externalId: string;
  single: Record<string, unknown>;
};

export function isMotionsoftStyleCrm(crm: CrmItem): boolean {
  const label = `${crm.title ?? ""} ${crm.name ?? ""}`.toLowerCase();
  return label.includes("motionsoft");
}

export function writeCrmProfileCreateSession(
  payload: CrmProfileCreateSessionPayload,
): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CRM_PROFILE_CREATE_SESSION_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / private mode
  }
}

/** Flatten nested CRM `single` shapes (MindBody / v2 wrappers / legacy). */
const NESTED_ENTITY_KEYS = [
  "single",
  "profile",
  "client",
  "contact",
  "member",
  "consumer",
  "person",
  "lead",
  "customer",
  "details",
  "record",
  "result",
  "data",
  "attributes",
  "field_values",
  "fields",
] as const;

export function unwrapCrmExternalEntity(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  let cur: Record<string, unknown> = { ...raw };
  const omit = new Set<string>([...NESTED_ENTITY_KEYS]);
  for (let depth = 0; depth < 8; depth++) {
    let inner: Record<string, unknown> | null = null;
    for (const key of NESTED_ENTITY_KEYS) {
      const v = cur[key];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        inner = v as Record<string, unknown>;
        break;
      }
    }
    if (!inner) return cur;
    const rest: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cur)) {
      if (!omit.has(k)) rest[k] = v;
    }
    cur = { ...inner, ...rest };
  }
  return cur;
}

function toFiniteInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  return null;
}

function normalizeSessionSingle(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t) return null;
    try {
      const p = JSON.parse(t) as unknown;
      return normalizeSessionSingle(p);
    } catch {
      return null;
    }
  }
  if (Array.isArray(raw)) {
    const first = raw[0];
    if (first && typeof first === "object" && !Array.isArray(first)) {
      return unwrapCrmExternalEntity(first as Record<string, unknown>);
    }
    return null;
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return unwrapCrmExternalEntity(raw as Record<string, unknown>);
  }
  return null;
}

export function readCrmProfileCreateSession(): CrmProfileCreateSessionPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CRM_PROFILE_CREATE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CrmProfileCreateSessionPayload;
    const ext = parsed?.externalId;
    const externalId =
      typeof ext === "string"
        ? ext
        : typeof ext === "number" && Number.isFinite(ext)
          ? String(ext)
          : "";
    const accountId = toFiniteInt(parsed?.accountId);
    const crmIdNumeric = toFiniteInt(parsed?.crmId);
    const identRaw = parsed?.crmIdentifier;
    const hasCrmIdentifier =
      identRaw !== undefined && identRaw !== null && String(identRaw).trim() !== "";
    const singleNorm = normalizeSessionSingle(parsed?.single);
    if (!parsed || accountId == null || !externalId || !singleNorm) {
      return null;
    }
    // Slug-based CRMs (e.g. abc-fitness) often have non-numeric `id`; mapping uses `crmIdentifier` in the URL.
    if (crmIdNumeric == null && !hasCrmIdentifier) {
      return null;
    }
    return {
      ...parsed,
      accountId,
      crmId: crmIdNumeric ?? 0,
      externalId,
      single: singleNorm,
    };
  } catch {
    return null;
  }
}

export function clearCrmProfileCreateSession(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(CRM_PROFILE_CREATE_SESSION_KEY);
  } catch {
    // ignore
  }
}

function splitCombinedName(raw: string): { first: string; last: string } {
  const name = raw.trim();
  if (!name) return { first: "", last: "" };
  const comma = name.split(",").map((x) => x.trim());
  if (comma.length >= 2 && comma[0] && comma[1]) {
    return { first: comma[1]!, last: comma[0]! };
  }
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return { first: parts[0]!, last: parts.slice(1).join(" ") };
  }
  return { first: name, last: "" };
}

/** Map GET externals/:id `single` into profile create form defaults (best-effort). */
export function mapCrmSingleToProfileFormDefaults(
  single: Record<string, unknown>,
): Record<string, string | string[] | null | undefined> {
  const s = unwrapCrmExternalEntity(single);

  let first = String(
    s.first_name ??
      s.FirstName ??
      s.fname ??
      s.given_name ??
      s.Firstname ??
      s.GivenName ??
      "",
  ).trim();
  let last = String(
    s.last_name ??
      s.LastName ??
      s.lname ??
      s.surname ??
      s.family_name ??
      s.Lastname ??
      s.Surname ??
      "",
  ).trim();

  const combined = String(
    s.name ??
      s.Name ??
      s.displayName ??
      s.DisplayName ??
      s.full_name ??
      s.FullName ??
      "",
  ).trim();
  if ((!first || !last) && combined) {
    const sp = splitCombinedName(combined);
    if (!first) first = sp.first;
    if (!last) last = sp.last;
  }

  const coerceText = (v: unknown): string => {
    if (v == null) return "";
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    return String(v).trim();
  };

  let email = coerceText(
    s.email ??
      s.Email ??
      s.email_address ??
      s.EmailAddress ??
      s.work_email ??
      s.primary_email ??
      s.PrimaryEmail ??
      s.contact_email ??
      s.ContactEmail ??
      s.user_email ??
      "",
  );
  if (!email || !email.includes("@")) {
    for (const [k, v] of Object.entries(s)) {
      if (!/email|e-mail|mail/i.test(k)) continue;
      const t = coerceText(v);
      if (t.includes("@") && t.length <= 254) {
        email = t;
        break;
      }
    }
  }
  const phone = String(
    s.phone_number ??
      s.phone ??
      s.mobile_phone ??
      s.MobilePhone ??
      s.cell_phone ??
      s.HomePhone ??
      s.home_phone ??
      s.CellPhone ??
      s.WorkPhone ??
      s.work_phone ??
      "",
  ).trim();

  let gender: "Male" | "Female" | undefined;
  const gRaw = s.gender ?? s.sex;
  const g =
    typeof gRaw === "number"
      ? gRaw === 1
        ? "male"
        : gRaw === 2
          ? "female"
          : ""
      : String(gRaw ?? "")
          .trim()
          .toLowerCase();
  if (g === "male" || g === "m" || g === "1") gender = "Male";
  else if (g === "female" || g === "f" || g === "2") gender = "Female";

  const rawBirth = String(
    s.birthday ??
      s.birth_date ??
      s.date_of_birth ??
      s.DateOfBirth ??
      s.dob ??
      s.BirthDate ??
      s.birthDate ??
      s.birthday_at ??
      "",
  ).trim();
  let birthday_year = "";
  let birthday_month = "";
  let birthday_day = "";
  if (rawBirth) {
    const slash = rawBirth.split("/");
    if (slash.length === 3 && slash[0] && slash[1] && slash[2]) {
      const mm = slash[0].padStart(2, "0");
      const dd = slash[1].padStart(2, "0");
      const yyyy = slash[2].slice(0, 4);
      if (yyyy.length === 4) {
        birthday_year = yyyy;
        birthday_month = mm;
        birthday_day = dd;
      }
    } else {
      const iso = rawBirth.includes("T")
        ? rawBirth.split("T")[0]
        : rawBirth.split(" ")[0];
      const parts = iso.split("-");
      if (parts.length === 3) {
        birthday_year = parts[0] ?? "";
        birthday_month = (parts[1] ?? "").padStart(2, "0");
        birthday_day = (parts[2] ?? "").padStart(2, "0");
      }
    }
  }

  const out: Record<string, string | string[] | null | undefined> = {};
  if (first) out.first_name = first;
  if (last) out.last_name = last;
  if (email && email.includes("@")) out.email = email;
  if (phone) out.phone_number = phone;
  if (gender) out.gender = gender;
  if (birthday_year) out.birthday_year = birthday_year;
  if (birthday_month) out.birthday_month = birthday_month;
  if (birthday_day) out.birthday_day = birthday_day;
  return out;
}
