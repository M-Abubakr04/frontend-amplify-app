"use client";

import { useState } from "react";
import { ResponsiveModalFooter } from "@/components/ui/responsive-modal";
import { Loader2 } from "lucide-react";
import type { NoteFormFieldsProps } from "@/types/profiles";
import type { MetricOption } from "@/types/metrics";
import type { ProfileExerciseItem } from "@/types/profiles";

export function NoteFormFields({
  editingNote,
  metricOptions,
  profileExercises,
  onSave,
  isSaving,
  onClose,
}: NoteFormFieldsProps) {
  const today = new Date().toISOString().slice(0, 10);
  const generalOption: MetricOption = {
    title: "General",
    metric: "General",
    metric_id: null,
  };
  const defaultMetric = metricOptions[0] ?? generalOption;

  const [formDate, setFormDate] = useState(() =>
    editingNote?.note_date
      ? new Date(editingNote.note_date).toISOString().slice(0, 10)
      : today,
  );
  const [formMetric, setFormMetric] = useState<MetricOption | null>(() => {
    if (!editingNote?.metric_id) return defaultMetric;
    const opt = metricOptions.find((o) => o.metric_id === editingNote.metric_id);
    return opt ?? defaultMetric;
  });
  const [formExercise, setFormExercise] = useState<ProfileExerciseItem | null>(() => {
    if (editingNote?.exercise_id && profileExercises.length) {
      const ex = profileExercises.find((e) => e.id === editingNote.exercise_id!);
      return ex ?? null;
    }
    return null;
  });
  const [formText, setFormText] = useState(editingNote?.note_text ?? "");
  const [formIsPrivate, setFormIsPrivate] = useState<"shared" | "private">(
    editingNote?.is_private === 1 ? "private" : "shared",
  );

  const handleSave = () => {
    onSave({
      note_date: formDate,
      note_text: formText.trim(),
      metric_id: formMetric?.metric_id ?? null,
      exercise_id: formExercise?.id ?? null,
      is_private: formIsPrivate === "private" ? 1 : 0,
    });
  };

  return (
    <>
      <div className="space-y-4 px-4 md:px-0">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Note Date
          </label>
          <input
            type="date"
            value={formDate}
            onChange={(e) => setFormDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Metric
          </label>
          <select
            value={formMetric?.metric_id ?? "general"}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "general") {
                setFormMetric(metricOptions[0] ?? null);
              } else {
                const opt = metricOptions.find((o) => o.metric_id === Number(v));
                setFormMetric(opt ?? null);
              }
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="general">General</option>
            {metricOptions
              .filter((o) => o.metric_id != null)
              .map((o) => (
                <option key={o.metric_id!} value={o.metric_id!}>
                  {o.title}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Exercise
          </label>
          <select
            value={formExercise?.id ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) {
                setFormExercise(null);
                return;
              }
              const ex = profileExercises.find((x) => x.id === Number(v));
              setFormExercise(ex ?? null);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">None</option>
            {profileExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Note Text
          </label>
          <textarea
            value={formText}
            onChange={(e) => setFormText(e.target.value)}
            rows={4}
            maxLength={1000}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            placeholder="Enter note…"
          />
          <p className="mt-1 text-xs text-slate-500">{formText.length}/1000</p>
        </div>
        <div>
          <p className="mb-2 block text-sm font-medium text-slate-700">Visibility</p>
          <div className="flex gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="is_private"
                checked={formIsPrivate === "shared"}
                onChange={() => setFormIsPrivate("shared")}
                className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">
                Shared to Users and Profiles
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="is_private"
                checked={formIsPrivate === "private"}
                onChange={() => setFormIsPrivate("private")}
                className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">Private to only Users</span>
            </label>
          </div>
        </div>
      </div>
      <ResponsiveModalFooter className="flex-row gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 md:flex-none md:px-4"
        >
          Close
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!formText.trim() || isSaving}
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
