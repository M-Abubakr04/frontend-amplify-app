/**
 * Centralized time/duration conversion helpers.
 */

/** Convert total seconds to HH:MM:SS string. Handles string, number, or null input. */
export function secondsToHms(seconds: string | number | null): string {
  if (seconds == null || seconds === "" || seconds === "0") return "00:00:00";
  if (typeof seconds === "string" && seconds.includes(":")) return seconds;
  const s = Math.round(Number(seconds));
  if (isNaN(s)) return "00:00:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

/** Convert HH:MM:SS (or MM:SS) string to total seconds. */
export function hmsToSeconds(hms: string): number {
  const parts = hms.split(":").map(Number);
  if (parts.length === 3)
    return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
  if (parts.length === 2) return (parts[0] || 0) * 60 + (parts[1] || 0);
  return Number(hms) || 0;
}

/** Clamp a user-typed time string to valid HH:MM:SS ranges (max 24:00:00). */
export function clampTime(val: string): string {
  const parts = val.replace(/[^0-9:]/g, "").split(":");
  const h = Math.min(Number(parts[0]) || 0, 24);
  const m = Math.min(Number(parts[1]) || 0, 59);
  const s = Math.min(Number(parts[2]) || 0, 59);
  if (h >= 24) return "24:00:00";
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

/** Parse an HH:MM:SS (or partial) string into hour, minute, second parts. */
export function parseHmsToParts(hms: string): [number, number, number] {
  const parts = (hms ?? "00:00:00").split(":").map((p) => parseInt(p, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/** Format hour / minute / second parts as HH:MM:SS (zero-padded). */
export function formatHmsParts(h: number, m: number, s: number): string {
  return [h, m, s].map((v) => String(Math.max(0, v)).padStart(2, "0")).join(":");
}
