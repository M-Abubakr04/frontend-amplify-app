import { FileText, StickyNote, UserPlus, type LucideIcon } from "lucide-react";
import { z } from "zod";

import type {
  AccountFormResponse,
  FormAnswer,
  ParQQuestion,
  ParqSignatureFile,
} from "@/types/profiles";

export const createProfileBaseTabs: {
  id: number;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 0, label: "Profile Info", icon: UserPlus },
  { id: 1, label: "PAR-Q", icon: FileText },
  { id: 2, label: "Notepad", icon: StickyNote },
];

export const createProfileSchema = z
  .object({
    first_name: z.string().min(1, "First name is required").max(50),
    last_name: z.string().min(1, "Last name is required").max(50),
    birthday_year: z.string().min(1, "Year required"),
    birthday_month: z.string().min(1, "Month required"),
    birthday_day: z.string().min(1, "Day required"),
    gender: z.enum(["Male", "Female"], { required_error: "Gender is required" }),
    measurement_system: z.enum(["imperial", "metric"]),
    heightFt: z.union([z.string(), z.number()]).optional(),
    heightIn: z.union([z.string(), z.number()]).optional(),
    heightM: z.union([z.string(), z.number()]).optional(),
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
  .refine(
    (data) => {
      if (data.measurement_system !== "imperial") return true;
      const ft = Number(data.heightFt);
      const inch = Number(data.heightIn);
      return (
        Number.isInteger(ft) &&
        ft >= 1 &&
        ft <= 8 &&
        Number.isInteger(inch) &&
        inch >= 0 &&
        inch <= 11
      );
    },
    { message: "Height: 1–8 ft, 0–11 in", path: ["heightFt"] },
  )
  .refine(
    (data) => {
      if (data.measurement_system !== "metric") return true;
      const m = Number(data.heightM);
      return !Number.isNaN(m) && m >= 1 && m <= 3;
    },
    { message: "Height: 1–3 m", path: ["heightM"] },
  )
  .refine(
    (data) => {
      if (data.client_access !== "1") return true;
      return !!data.email && data.email.trim().length > 0;
    },
    { message: "Email is required when client access is on", path: ["email"] },
  )
  .refine(
    (data) => {
      if (!data.groups || data.groups.length <= 1) return true;
      return data.primary_group != null;
    },
    {
      message: "Primary group is required when multiple groups",
      path: ["primary_group"],
    },
  );

export type CreateProfileFormValues = z.infer<typeof createProfileSchema>;

export const createProfileFormDefaults = {
  first_name: "",
  last_name: "",
  birthday_year: "",
  birthday_month: "",
  birthday_day: "",
  gender: undefined,
  measurement_system: "imperial" as const,
  heightFt: "",
  heightIn: "",
  heightM: "",
  email: "",
  phone_number: "",
  inbody_user_token: "",
  styku_email: "",
  evolt_email: "",
  evolt_phone: "",
  client_access: "0" as const,
  groups: [] as number[],
  staffs: [] as number[],
  primary_group: null as number | null,
  notepad_text: "",
} as unknown as CreateProfileFormValues;

export const createProfileBirthMonths = [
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

export const createProfileBirthDays = Array.from({ length: 31 }, (_, i) =>
  i + 1 < 10 ? `0${i + 1}` : `${i + 1}`,
);

const currentBirthYear = new Date().getFullYear();

export const createProfileBirthYears = Array.from({ length: 101 }, (_, i) =>
  String(currentBirthYear - i),
);

/** Inline PAR-Q row on create-profile page */
export interface ParQQuestionRowProps {
  item: ParQQuestion;
  index: number;
  value: string | number | ParqSignatureFile | null;
  onChange: (v: string | number | ParqSignatureFile | null) => void;
  signature: ParqSignatureFile | null;
  onSetSignature: () => void;
  onClearSignature: () => void;
}

/** Dynamic account form tab on profile create flow (`formId` kept for caller consistency). */
export interface CreateProfileFormTabProps {
  formData: AccountFormResponse["data"];
  formId: number;
  answers: FormAnswer[];
  signature: string | null;
  setAnswers: (answers: FormAnswer[]) => void;
  setSignature: (sig: string | null) => void;
  onOpenSignatureModal: () => void;
}
