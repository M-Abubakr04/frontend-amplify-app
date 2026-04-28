import type { TaskItem, TaskFormPayload } from "@/types/tasks";
import type { MultiSelectOption } from "@/components/ui/multi-select-dropdown";

export type { TaskFormPayload };

// ─── Constants ────────────────────────────────────────────────────────────────

export const TASK_TABLE_COLUMNS = [
  { key: "title", label: "Task Name" },
  { key: "status", label: "Status" },
  { key: "type", label: "Task Type" },
  { key: "profile", label: "Profile" },
  { key: "perform_at", label: "Task Date" },
  { key: "completed_at", label: "Completed Date" },
  { key: "completed_by", label: "Completed By" },
];

export const IS_COMPLETED_OPTIONS = [
  { value: "all", label: "All" },
  { value: "0", label: "Open" },
  { value: "1", label: "Completed" },
];

export const TASK_TYPE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "general", label: "General" },
  { value: "complete_metric", label: "Metrics" },
  { value: "complete_form", label: "Forms" },
  { value: "new_goal", label: "Goals" },
  { value: "contact", label: "Contact" },
];

export const TASK_TYPE_FORM_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Select type..." },
  { value: "general", label: "General" },
  { value: "complete_metric", label: "Metrics" },
  { value: "complete_form", label: "Forms" },
  { value: "new_goal", label: "Goals" },
  { value: "contact", label: "Contact" },
];

export const PRIORITY_OPTIONS: { value: string; label: string }[] = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TaskFormProps {
  task: TaskItem | null | undefined;
  onSave: (payload: TaskFormPayload) => void;
  onClose: () => void;
  isSaving: boolean;
  staffOptions: MultiSelectOption[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** API type value → display label (General, Metrics, Forms, Goals, Contact) */
export function taskTypeLabel(type: string | null | undefined): string {
  if (type == null || type === "") return "—";
  const opt = TASK_TYPE_FILTER_OPTIONS.find((o) => o.value === type);
  return opt?.label ?? type;
}

export function getTaskProfileName(task: TaskItem): string {
  const p = task.profiles?.[0];
  if (!p) return "—";
  const name = [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
  return name || "—";
}

export function getCompletedByName(task: TaskItem): string {
  const cb = task.completed_by;
  if (cb == null || typeof cb !== "object") return "—";
  const name =
    "name" in cb && typeof (cb as { name?: string }).name === "string"
      ? (cb as { name: string }).name
      : null;
  if (name) return name;
  const first =
    "first_name" in cb ? (cb as { first_name?: string }).first_name : undefined;
  const last = "last_name" in cb ? (cb as { last_name?: string }).last_name : undefined;
  return [first, last].filter(Boolean).join(" ").trim() || "—";
}

export function statusLabel(isCompleted: boolean | null | undefined): string {
  if (isCompleted === true) return "Completed";
  if (isCompleted === false) return "Open";
  return "—";
}
