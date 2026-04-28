import type {
  CreateProfilePayload,
  ParQAnswer,
  ParqSignatureFile,
} from "@/types/profiles";
import type { CreateProfileFormValues } from "@/types/create-profile-form";

export function buildProfileCreatePayload(
  values: CreateProfileFormValues,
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
    gender: values.gender,
    birthday,
    measurement_system: values.measurement_system,
    client_access: values.client_access,
    groups: values.groups ?? [],
    staffs: values.staffs ?? [],
    primary_group: values.primary_group ?? null,

    ...(isImperial
      ? {
          heightFt: Number(values.heightFt) ?? 0,
          heightIn: Number(values.heightIn) ?? 0,
        }
      : {
          heightM: String(Number(values.heightM) ?? ""),
        }),
  };

  const email = values.email?.trim();
  if (email) payload.email = email;

  const phone = values.phone_number?.trim();
  if (phone) payload.phone_number = phone;

  const inbody = values.inbody_user_token?.trim();
  if (inbody) payload.inbody_user_token = inbody;

  const styku = values.styku_email?.trim();
  if (styku) payload.styku_email = styku;

  const evoltEmail = values.evolt_email?.trim();
  if (evoltEmail) payload.evolt_email = evoltEmail;

  const evoltPhone = values.evolt_phone?.trim();
  if (evoltPhone) payload.evolt_phone = evoltPhone;

  const notepad = values.notepad_text?.trim();
  if (notepad) payload.notepad_text = notepad;

  if (parqFiltered.length > 0) payload.parq = parqFiltered;
  if (parqSignature) payload.parq_signature = parqSignature;

  if (photoPath) payload.pic = photoPath;

  return payload;
}
