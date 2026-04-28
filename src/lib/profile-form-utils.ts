import { z } from "zod";
import type {
  CreateProfilePayload,
  ParQAnswer,
  ParqSignatureFile,
  ProfileDetail,
} from "@/types/profiles";

const numFromInput = z.preprocess((v) => {
  if (v === "" || v == null) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
}, z.number().optional());

const genderFromInput = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.enum(["Male", "Female"], { required_error: "Gender is required" }).optional(),
);

export const profileFormSchema = z
  .object({
    first_name: z.string().min(1, "First name is required").max(50),
    last_name: z.string().min(1, "Last name is required").max(50),
    birthday_year: z.string().min(1, "Year required"),
    birthday_month: z.string().min(1, "Month required"),
    birthday_day: z.string().min(1, "Day required"),
    measurement_system: z.enum(["imperial", "metric"]),
    gender: genderFromInput,
    heightFt: numFromInput,
    heightIn: numFromInput,
    heightM: numFromInput,
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    phone_number: z.string().optional(),
    inbody_user_token: z.string().optional(),
    styku_email: z.string().email("Invalid email").optional().or(z.literal("")),
    evolt_email: z.string().optional(),
    evolt_phone: z.string().optional(),
    client_access: z.enum(["0", "1"]),
    groups: z.array(z.number()),
    staffs: z.array(z.number()),
    primary_group: z.number().nullable(),
    notepad_text: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.gender || (data.gender !== "Male" && data.gender !== "Female")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Gender is required",
        path: ["gender"],
      });
    }

    if (data.measurement_system === "imperial") {
      if (data.heightFt == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Height (ft) is required",
          path: ["heightFt"],
        });
      } else {
        const ft = data.heightFt;
        if (!Number.isInteger(ft) || ft < 1 || ft > 8) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Height: 1–8 ft",
            path: ["heightFt"],
          });
        }
      }
      if (data.heightIn == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Height (in) is required",
          path: ["heightIn"],
        });
      } else {
        const inch = data.heightIn;
        if (!Number.isInteger(inch) || inch < 0 || inch > 11) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Height: 0–11 in",
            path: ["heightIn"],
          });
        }
      }
    } else {
      if (data.heightM == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Height (m) is required",
          path: ["heightM"],
        });
      } else {
        const m = data.heightM;
        if (m < 1 || m > 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Height: 1–3 m",
            path: ["heightM"],
          });
        }
      }
    }

    if (data.client_access === "1" && (!data.email || !data.email.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email is required when client access is on",
        path: ["email"],
      });
    }

    if (data.groups && data.groups.length > 1 && data.primary_group == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Primary group is required when multiple groups",
        path: ["primary_group"],
      });
    }
  });

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const MONTHS = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
];
export const DAYS = Array.from({ length: 31 }, (_, i) =>
  i + 1 < 10 ? `0${i + 1}` : `${i + 1}`,
);
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: 101 }, (_, i) => String(CURRENT_YEAR - i));

export function buildProfilePayload(
  values: ProfileFormValues,
  parq: ParQAnswer[],
  parqSignature: ParqSignatureFile | null,
  photoPath: string | undefined,
): CreateProfilePayload {
  const birthday = `${values.birthday_year}-${values.birthday_month}-${values.birthday_day}`;
  const parqFiltered = parq
    .filter((a) => a.value != null)
    .map((a) => ({ parq_id: a.parq_id, value: a.value }));
  const isImperial = values.measurement_system === "imperial";
  const payload: CreateProfilePayload = {
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    birthday,
    gender: values.gender ?? "",
    heightFt: isImperial ? (values.heightFt ?? 0) : undefined,
    heightIn: isImperial ? (values.heightIn ?? 0) : undefined,
    heightM: isImperial ? "" : String(values.heightM ?? ""),
    heightCm: "",
    email: values.email?.trim() ?? "",
    phone_number: values.phone_number?.trim() ?? "",
    client_access: values.client_access,
    parq: parqFiltered.length > 0 ? parqFiltered : undefined,
    parq_signature: parqSignature ?? undefined,
    styku_email: values.styku_email?.trim() ?? "",
    inbody_user_token: values.inbody_user_token?.trim() ?? "",
    evolt_email: values.evolt_email?.trim() ?? "",
    evolt_phone: values.evolt_phone?.trim() ?? "",
    groups: values.groups ?? [],
    staffs: values.staffs ?? [],
    notepad_text: values.notepad_text?.trim() ?? "",
    measurement_system: values.measurement_system,
    primary_group: values.primary_group ?? null,
  };
  if (photoPath) payload.pic = photoPath;
  return payload;
}

function toIdList(value: number[] | { id: number }[] | null | undefined): number[] {
  if (!value || !Array.isArray(value)) return [];
  return value
    .map((item) =>
      typeof item === "object" && item != null && "id" in item ? item.id : Number(item),
    )
    .filter((id) => !Number.isNaN(id));
}

/** Map profile API response to form default values */
export function profileToFormValues(profile: {
  first_name?: string | null;
  last_name?: string | null;
  birthday?: string | null;
  gender?: string | null;
  measurement_system?: string | null;
  heightFt?: number | string | null;
  heightIn?: number | string | null;
  heightM?: number | string | null;
  email?: string | null;
  phone_number?: string | null;
  inbody_user_token?: string | null;
  styku_email?: string | null;
  evolt_email?: string | null;
  evolt_phone?: string | null;
  client_access?: string | number | null;
  groups?: number[] | { id: number }[];
  staffs?: number[] | { id: number }[];
  /** API may return users as array of ids ([6926]) or array of objects ([{ id: 6926 }]) */
  users?: number[] | { id: number }[];
  primary_group?: number | null;
  notepad_text?: string | null;
}): ProfileFormValues {
  const b = profile.birthday ?? "";
  const [y, m, d] = b.split("-");
  const staffs =
    toIdList(profile.staffs).length > 0
      ? toIdList(profile.staffs)
      : toIdList(profile.users as number[] | { id: number }[] | undefined);
  const groups = toIdList(profile.groups as number[] | { id: number }[] | undefined);
  return {
    first_name: profile.first_name ?? "",
    last_name: profile.last_name ?? "",
    birthday_year: y ?? "",
    birthday_month: m ?? "",
    birthday_day: d ?? "",
    gender: (profile.gender as "Male" | "Female") ?? undefined,
    measurement_system:
      (profile.measurement_system as "imperial" | "metric") ?? "imperial",
    heightFt:
      profile.heightFt != null && profile.heightFt !== ""
        ? Number(profile.heightFt)
        : undefined,
    heightIn:
      profile.heightIn != null && profile.heightIn !== ""
        ? Number(profile.heightIn)
        : undefined,
    heightM:
      profile.heightM != null && profile.heightM !== ""
        ? Number(profile.heightM)
        : undefined,
    email: profile.email ?? "",
    phone_number: profile.phone_number ?? "",
    inbody_user_token: profile.inbody_user_token ?? "",
    styku_email: profile.styku_email ?? "",
    evolt_email: profile.evolt_email ?? "",
    evolt_phone: profile.evolt_phone ?? "",
    client_access:
      profile.client_access === 1 || profile.client_access === "1" ? "1" : "0",
    groups,
    staffs,
    primary_group: profile.primary_group ?? null,
    notepad_text: profile.notepad_text ?? "",
  };
}

export function getMissingRequiredFields(p?: ProfileDetail) {
  if (!p) return [];

  const missing: string[] = [];

  if (!p.first_name?.trim()) missing.push("First name");
  if (!p.last_name?.trim()) missing.push("Last name");
  if (!p.gender) missing.push("Sex");
  if (!p.birthday) missing.push("Birthday");

  if (p.measurement_system === "imperial") {
    if (p.heightFt == null || p.heightFt === "") missing.push("Height (ft)");
    if (p.heightIn === "" || p.heightIn === null || p.heightIn === undefined)
      missing.push("Height (in)");
  } else {
    if (p.heightM == null || p.heightM === "") missing.push("Height (m)");
  }

  return missing;
}
