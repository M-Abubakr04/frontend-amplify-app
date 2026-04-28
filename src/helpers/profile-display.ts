export function profileDisplayInitials(
  first?: string | null,
  last?: string | null,
): string {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?";
}
