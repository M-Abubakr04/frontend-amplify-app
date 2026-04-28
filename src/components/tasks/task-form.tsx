"use client";

import { useState } from "react";
import { ResponsiveModalFooter } from "@/components/ui/responsive-modal";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";
import { Loader2 } from "lucide-react";
import { toTasksApiDateTime } from "@/hooks/use-tasks";
import { TASK_TYPE_FORM_OPTIONS, PRIORITY_OPTIONS } from "@/helpers/tasks";
import type { TaskFormProps } from "@/types/tasks";

export function TaskForm({
  task,
  onSave,
  onClose,
  isSaving,
  staffOptions,
  profileOptions,
  lockedProfileId,
}: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [taskType, setTaskType] = useState(task?.type ?? "");
  const [priority, setPriority] = useState(task?.priority ?? "normal");
  const [dueDate, setDueDate] = useState(
    task?.perform_at ? new Date(task.perform_at).toISOString().slice(0, 10) : "",
  );
  const [assigneeIds, setAssigneeIds] = useState<number[]>(
    () => task?.users?.map((u) => u.id) ?? [],
  );
  const [selectedProfiles, setSelectedProfiles] = useState<number[]>(() => {
    if (task?.profiles && task.profiles.length > 0)
      return task.profiles.map((p) => p.id);
    if (lockedProfileId != null) return [lockedProfileId];
    return [];
  });

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed || selectedProfiles.length === 0) return;
    const performAt =
      dueDate.trim() &&
      toTasksApiDateTime(new Date(dueDate.trim() + "T00:00:00"), false);
    onSave({
      title: trimmed,
      type: taskType.trim() || null,
      priority: priority.trim() || null,
      description: description.trim() || null,
      perform_at: performAt || null,
      user_ids: assigneeIds.length > 0 ? assigneeIds : undefined,
      profile_ids: selectedProfiles.length > 0 ? selectedProfiles : undefined,
    });
  };

  return (
    <>
      <div className="space-y-4 px-4 md:px-0 max-h-[calc(100dvh-300px)] overflow-y-auto">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Type
            </label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {TASK_TYPE_FORM_OPTIONS.map((o) => (
                <option key={o.value || "empty"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Optional description"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        {staffOptions.length > 0 && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Assignees
            </label>
            <MultiSelectDropdown
              placeholder="Select staff..."
              options={staffOptions}
              selected={assigneeIds}
              onChange={setAssigneeIds}
              className="w-full"
            />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Profile(s) <span className="text-rose-500">*</span>
          </label>
          <MultiSelectDropdown
            placeholder="Select profile(s)…"
            options={profileOptions}
            selected={selectedProfiles}
            onChange={setSelectedProfiles}
            disabled={lockedProfileId != null}
            className="w-full"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="flex h-10 w-full items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>
      <ResponsiveModalFooter className="flex-row gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!title.trim() || selectedProfiles.length === 0 || isSaving}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
        >
          {isSaving ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving…
            </span>
          ) : (
            "Save"
          )}
        </button>
      </ResponsiveModalFooter>
    </>
  );
}
