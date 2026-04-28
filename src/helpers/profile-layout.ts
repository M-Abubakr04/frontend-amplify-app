/** Two-letter avatar fallback from profile name parts. */
export function profileInitials(
  first: string | null | undefined,
  last: string | null | undefined,
): string {
  const f = (first ?? "").trim().charAt(0);
  const l = (last ?? "").trim().charAt(0);
  if (f || l) return `${f}${l}`.toUpperCase() || "?";
  return "?";
}

/** Age in full years from a birthday string (API / ISO), or null if invalid. */
export function profileAgeFromBirthday(
  birthday: string | null | undefined,
): number | null {
  if (!birthday) return null;
  const birth = new Date(birthday);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

/** Pill classes for profile detail horizontal nav tabs. */
export function profileNavTabClass(active: boolean): string {
  return `shrink-0 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 touch-manipulation ${
    active
      ? "bg-blue-600 text-white shadow-md shadow-blue-500/30"
      : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
  }`;
}
