"use client";

import { useState, useMemo } from "react";
import { ResponsiveModalFooter } from "@/components/ui/responsive-modal";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";
import {
  TIME_OPTIONS,
  toYMD,
  parseEventDateParts,
  formatTimeLabel,
} from "@/helpers/calendar";
import { SearchableSelect } from "@/components/calendar/searchable-select";
import type { EventFormProps } from "@/types/events";

export function EventForm({
  event,
  defaultDate,
  defaultTime,
  userOptions,
  profileOptions,
  lockedProfileId,
  metricOptions,
  workoutOptions,
  onSave,
  onClose,
  isSaving,
}: EventFormProps) {
  const today = toYMD(new Date());
  const nowH = new Date().getHours();
  const defaultStart = defaultTime ?? `${String(nowH).padStart(2, "0")}:00`;

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [date, setDate] = useState(() => {
    if (event?.start_at) return parseEventDateParts(event.start_at).date;
    return defaultDate ?? today;
  });
  const [startTime, setStartTime] = useState(() => {
    if (event?.start_at) return parseEventDateParts(event.start_at).time;
    return defaultStart;
  });
  const [endTime, setEndTime] = useState(() => {
    if (event?.end_at) return parseEventDateParts(event.end_at).time;
    const idx = TIME_OPTIONS.indexOf(defaultStart);
    return TIME_OPTIONS[Math.min(idx + 4, TIME_OPTIONS.length - 1)] ?? "01:00";
  });
  const [selectedUsers, setSelectedUsers] = useState<number[]>(
    () => event?.users?.map((u) => u.id) ?? [],
  );
  const [selectedProfiles, setSelectedProfiles] = useState<number[]>(() => {
    if (event?.profiles && event.profiles.length > 0)
      return event.profiles.map((p) => p.id);
    if (lockedProfileId != null) return [lockedProfileId];
    return [];
  });
  const [selectedMetrics, setSelectedMetrics] = useState<number[]>(
    () => event?.metrics?.map((m) => m.metric?.id ?? m.id) ?? [],
  );
  const [workoutId, setWorkoutId] = useState<number | null>(
    () => event?.workout?.id ?? null,
  );

  const validEndOptions = useMemo(
    () => TIME_OPTIONS.filter((t) => t > startTime),
    [startTime],
  );

  const handleStartChange = (val: string) => {
    setStartTime(val);
    if (endTime <= val) {
      const idx = TIME_OPTIONS.indexOf(val);
      setEndTime(TIME_OPTIONS[Math.min(idx + 4, TIME_OPTIONS.length - 1)]);
    }
  };

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed || !date || !startTime || !endTime) return;
    onSave({
      title: trimmed,
      description: description.trim(),
      date,
      start_time: startTime,
      end_time: endTime,
      users: selectedUsers,
      profiles: selectedProfiles,
      metrics: selectedMetrics,
      workout_id: workoutId,
    });
  };

  return (
    <>
      <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 pb-2 md:px-0 ">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Event Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Training Session"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Date <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="flex h-10 w-full items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Start Time <span className="text-rose-500">*</span>
            </label>
            <select
              value={startTime}
              onChange={(e) => handleStartChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {formatTimeLabel(t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              End Time <span className="text-rose-500">*</span>
            </label>
            <select
              value={
                validEndOptions.includes(endTime)
                  ? endTime
                  : (validEndOptions[0] ?? endTime)
              }
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {validEndOptions.map((t) => (
                <option key={t} value={t}>
                  {formatTimeLabel(t)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <MultiSelectDropdown
          label="User(s)"
          options={userOptions}
          selected={selectedUsers}
          onChange={setSelectedUsers}
          placeholder="Select user(s)…"
        />
        <MultiSelectDropdown
          label="Profile(s)"
          options={profileOptions}
          selected={selectedProfiles}
          onChange={setSelectedProfiles}
          placeholder="Select profile(s)…"
          disabled={lockedProfileId != null}
        />
        <MultiSelectDropdown
          label="Metric(s)"
          options={metricOptions}
          selected={selectedMetrics}
          onChange={setSelectedMetrics}
          placeholder="Select metric(s)…"
        />
        <SearchableSelect
          label="Workout"
          options={workoutOptions}
          value={workoutId}
          onChange={setWorkoutId}
          placeholder="None"
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Event Note
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Optional notes…"
            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>
      <ResponsiveModalFooter className="flex-row gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-medium md:flex-none md:px-4"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSaving || !title.trim() || !date}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
        >
          {isSaving ? "Saving…" : event ? "Update Event" : "Create Event"}
        </button>
      </ResponsiveModalFooter>
    </>
  );
}
