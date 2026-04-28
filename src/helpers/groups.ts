/**
 * Extract selected IDs from a detail field value.
 * Supervisor value is an array: [{id, title}, ...]
 * Staff value is an object keyed by index: {"2": {id, title}, "3": {id, title}, ...}
 */
export function extractSelectedIds(value: unknown): number[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v: { id: number }) => v.id).filter(Boolean);
  }
  if (typeof value === "object") {
    return Object.values(value as Record<string, { id: number }>)
      .map((v) => v.id)
      .filter(Boolean);
  }
  return [];
}
