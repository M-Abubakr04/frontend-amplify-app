import type { ProfileNoteItem } from "@/types/profiles";
import type { MetricOption } from "@/types/metrics";

export type { MetricOption };

// ─── Constants ────────────────────────────────────────────────────────────────

export const JOURNAL_SORT_COLUMNS = [
  { key: "note_date" as const, label: "Date" },
  { key: "metrics.category" as const, label: "Category" },
  { key: "metrics.metric" as const, label: "Metric / Exercise" },
  { key: "note_text" as const, label: "Notes" },
  { key: "created_by" as const, label: "User" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getNoteCategory(note: ProfileNoteItem): string {
  if (note.exercise) return "Exercise";
  const m = note.metric ?? note.metrics;
  if (!m) return "General";
  const cat =
    "category_name" in m ? m.category_name : (m as { category?: string }).category;
  return cat ?? "General";
}

export function getNoteMetricExercise(note: ProfileNoteItem): string {
  if (note.exercise?.title) return note.exercise.title;
  const m = note.metric ?? note.metrics;
  if (!m) return "General";
  const name = "name" in m ? m.name : (m as { metric?: string }).metric;
  return name ?? "General";
}

export function getNoteUser(note: ProfileNoteItem): string {
  const cb = note.created_by;
  if (cb == null) return "—";
  if (typeof cb === "object" && cb && "full_name" in cb)
    return (cb as { full_name?: string }).full_name ?? "—";
  return String(cb);
}
