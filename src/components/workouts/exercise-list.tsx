"use client";

import type {
  ExerciseDropdownItem,
  ExerciseListProps,
  SectionOrExercise,
  WorkoutExerciseItem,
  WorkoutSet,
} from "@/types/workouts";

export type { ExerciseListProps } from "@/types/workouts";
import {
  fetchExerciseDetail,
  fetchPreviousExercise,
  fetchExerciseNotes,
} from "@/hooks/use-workouts";
import { ExerciseSetsTable } from "./exercise-sets-table";
import { DurationPicker } from "./duration-picker";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  MessageSquare,
  Minus,
  MoreHorizontal,
  Plus,
  ArrowLeftRight,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  putNumbers,
  makeId,
  defaultSet,
  avgField,
  avgTime,
} from "@/lib/workout-exercise-list";

// ── Sortable wrapper ────────────────────────────────────────────────────────────

function SortableItem({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? transition : undefined,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="mb-3">
      <div className="flex items-start">
        <div
          {...listeners}
          className="mt-3.5 flex h-10 w-7 shrink-0 cursor-grab items-center justify-center touch-none active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5 text-slate-300" />
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

// ── Section row ─────────────────────────────────────────────────────────────────

function SectionRow({
  item,
  onTitleChange,
  onDelete,
}: {
  item: SectionOrExercise & { type: "section" };
  onTitleChange: (title: string) => void;
  onDelete: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-white">
          §
        </span>
        <input
          type="text"
          value={item.title}
          onChange={(e) => onTitleChange(e.target.value.slice(0, 100))}
          placeholder="Section Name"
          className="flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
        />
        <button
          onClick={onDelete}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ── Exercise row ────────────────────────────────────────────────────────────────

function ExerciseRow({
  item,
  exercisesList,
  profileId,
  measurementSystem,
  onUpdate: updateExercise,
  onDelete,
  onSelectExercise,
}: {
  item: WorkoutExerciseItem;
  exercisesList: ExerciseDropdownItem[];
  profileId: number | null;
  measurementSystem: string;
  onUpdate: (patch: Partial<WorkoutExerciseItem>) => void;
  onDelete: () => void;
  onSelectExercise: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [replaceSearch, setReplaceSearch] = useState("");
  const [replaceDropdownOpen, setReplaceDropdownOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  // Close actions dropdown on outside click
  const handleActionsBlur = useCallback(() => {
    setTimeout(() => setActionsOpen(false), 150);
  }, []);

  const isMetric = measurementSystem === "metric";
  const hasVars = !!item.variables;
  const sets = useMemo(() => item.sets ?? [], [item.sets]);
  const vars = new Set(item.variables ?? []);

  const handleSelect = useCallback(
    async (exercise: ExerciseDropdownItem) => {
      setLoading(true);
      try {
        const detail = await fetchExerciseDetail(exercise.id);
        let initialSets: WorkoutSet[] = [defaultSet(isMetric)];
        if (profileId) {
          const prevSets = await fetchPreviousExercise(profileId, exercise.id);
          if (prevSets && prevSets.length > 0) initialSets = prevSets;
        }
        const noteData = profileId
          ? await fetchExerciseNotes(profileId, exercise.id)
          : null;
        updateExercise({
          id: String(exercise.id),
          title: detail.title,
          variables: detail.variables,
          sets: initialSets,
          note: noteData ? { id: noteData.id, note_text: noteData.note_text } : null,
        });
      } catch {
        updateExercise({
          id: String(exercise.id),
          title: exercise.title,
          variables: ["reps", "weight"],
          sets: [defaultSet(isMetric)],
        });
      } finally {
        setLoading(false);
        setSearchTerm("");
        setDropdownOpen(false);
      }
    },
    [profileId, isMetric, updateExercise],
  );

  const handleReplaceSelect = useCallback(
    async (exercise: ExerciseDropdownItem) => {
      setReplacing(false);
      setReplaceSearch("");
      setReplaceDropdownOpen(false);
      setLoading(true);
      try {
        const detail = await fetchExerciseDetail(exercise.id);
        let initialSets: WorkoutSet[] = [defaultSet(isMetric)];
        if (profileId) {
          const prevSets = await fetchPreviousExercise(profileId, exercise.id);
          if (prevSets && prevSets.length > 0) initialSets = prevSets;
        }
        const noteData = profileId
          ? await fetchExerciseNotes(profileId, exercise.id)
          : null;
        updateExercise({
          id: String(exercise.id),
          title: detail.title,
          variables: detail.variables,
          sets: initialSets,
          note: noteData ? { id: noteData.id, note_text: noteData.note_text } : null,
        });
      } catch {
        updateExercise({
          id: String(exercise.id),
          title: exercise.title,
          variables: ["reps", "weight"],
          sets: [defaultSet(isMetric)],
        });
      } finally {
        setLoading(false);
      }
    },
    [profileId, isMetric, updateExercise],
  );

  const applyToAllSets = useCallback(
    (field: string, value: number | string) => {
      updateExercise({ sets: sets.map((s) => ({ ...s, [field]: value })) });
    },
    [sets, updateExercise],
  );

  const handleSetsCountChange = useCallback(
    (newCount: number) => {
      const clamped = Math.max(1, Math.min(25, newCount));
      if (clamped === sets.length) return;
      if (clamped < sets.length) {
        updateExercise({ sets: sets.slice(0, clamped) });
      } else {
        const last = sets[sets.length - 1] ?? defaultSet(isMetric);
        const added = Array.from({ length: clamped - sets.length }, () => ({
          ...last,
          completed: false,
        }));
        updateExercise({ sets: [...sets, ...added] });
      }
    },
    [sets, isMetric, updateExercise],
  );

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        <span className="text-sm text-slate-500">Loading exercise...</span>
      </div>
    );
  }

  // ── Unresolved — search & select ───────────────────────────────────────────
  if (!hasVars) {
    const filtered = exercisesList.filter((e) =>
      e.title.toLowerCase().includes(searchTerm.toLowerCase()),
    );
    return (
      <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/30 p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
            {item.number}
          </span>
          <div className="relative flex-1">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder="Search exercises..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            {dropdownOpen && filtered.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                {filtered.slice(0, 50).map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => handleSelect(ex)}
                    className="flex w-full items-center px-4 py-3 text-left text-sm text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
                  >
                    <span className="truncate">{ex.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={onDelete}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ── Resolved — full exercise card ──────────────────────────────────────────
  const weightUnit = sets[0]?.weight_unit ?? (isMetric ? "kg" : "lbs");
  const distanceUnit = sets[0]?.distance_unit ?? (isMetric ? "km" : "yd");

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${replacing || actionsOpen ? "overflow-visible" : "overflow-hidden"}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
          {item.number}
        </span>
        <button
          onClick={() => onSelectExercise(Number(item.id))}
          className="mr-auto min-w-0 flex-1 truncate text-left text-sm font-semibold text-slate-800 underline-offset-2 hover:text-blue-600 hover:underline"
        >
          {item.title}
        </button>

        {/* Desktop: individual action buttons */}
        <button
          onClick={() => setNoteOpen((p) => !p)}
          className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
            item.note?.note_text
              ? "bg-amber-50 text-amber-500"
              : "text-slate-300 hover:bg-slate-100 hover:text-slate-500"
          }`}
          title="Note"
        >
          <MessageSquare className="h-4 w-4" />
        </button>
        <button
          onClick={() => {
            setReplacing(true);
            setReplaceSearch("");
            setReplaceDropdownOpen(true);
            setTimeout(() => replaceInputRef.current?.focus(), 0);
          }}
          className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-blue-50 hover:text-blue-500"
          title="Replace exercise"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        <button
          onClick={onDelete}
          className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
          title="Remove exercise"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        {/* Mobile only: actions collapsed into … dropdown */}
        <div ref={actionsRef} className="relative sm:hidden">
          <button
            onClick={() => setActionsOpen((p) => !p)}
            onBlur={handleActionsBlur}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            title="Actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {actionsOpen && (
            <div className="absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  setNoteOpen((p) => !p);
                  setActionsOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 ${item.note?.note_text ? "text-amber-600" : "text-slate-700"}`}
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                {item.note?.note_text ? "Edit Note" : "Add Note"}
              </button>
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  setActionsOpen(false);
                  setReplacing(true);
                  setReplaceSearch("");
                  setReplaceDropdownOpen(true);
                  setTimeout(() => replaceInputRef.current?.focus(), 0);
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ArrowLeftRight className="h-4 w-4 shrink-0" />
                Replace
              </button>
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  setActionsOpen(false);
                  onDelete();
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-rose-600 transition-colors hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Replace search overlay */}
      {replacing && (
        <div className="border-t border-blue-100 bg-blue-50/40 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                ref={replaceInputRef}
                type="text"
                value={replaceSearch}
                onChange={(e) => setReplaceSearch(e.target.value)}
                onFocus={() => setReplaceDropdownOpen(true)}
                onBlur={() => setTimeout(() => setReplaceDropdownOpen(false), 150)}
                placeholder="Search replacement exercise..."
                className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              {replaceDropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                  {exercisesList
                    .filter((e) =>
                      e.title.toLowerCase().includes(replaceSearch.toLowerCase()),
                    )
                    .slice(0, 50)
                    .map((ex) => {
                      const isCurrent = String(ex.id) === item.id;
                      return (
                        <button
                          key={ex.id}
                          onClick={() => {
                            if (!isCurrent) handleReplaceSelect(ex);
                          }}
                          className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${
                            isCurrent
                              ? "bg-blue-50 font-semibold text-blue-700 cursor-default"
                              : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                          }`}
                        >
                          <span className="truncate">{ex.title}</span>
                          {isCurrent && (
                            <span className="ml-2 shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-600">
                              Current
                            </span>
                          )}
                        </button>
                      );
                    })}
                  {exercisesList.filter((e) =>
                    e.title.toLowerCase().includes(replaceSearch.toLowerCase()),
                  ).length === 0 && (
                    <p className="px-4 py-3 text-sm text-slate-400">
                      No exercises found
                    </p>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={() => {
                setReplacing(false);
                setReplaceSearch("");
                setReplaceDropdownOpen(false);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              title="Cancel replace"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk controls */}
      <div className="flex flex-wrap items-stretch gap-2 border-t border-slate-100 bg-slate-50/60 px-3 py-3">
        {/* Sets stepper */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
          <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Sets
          </span>
          <button
            onClick={() => handleSetsCountChange(sets.length - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 active:scale-95"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[2ch] text-center text-sm font-bold text-slate-800 px-1">
            {sets.length}
          </span>
          <button
            onClick={() => handleSetsCountChange(sets.length + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {vars.has("reps") && (
          <div className="flex min-w-15 flex-1 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Reps
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={avgField(sets, "reps") || ""}
              onChange={(e) =>
                applyToAllSets(
                  "reps",
                  Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                )
              }
              placeholder="0"
              className="w-full bg-transparent text-center text-base font-bold text-slate-800 outline-none"
            />
          </div>
        )}

        {vars.has("weight") && (
          <div className="flex min-w-18 flex-1 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {weightUnit}
            </span>
            <input
              type="number"
              min={0}
              max={5000}
              step="0.01"
              value={avgField(sets, "weight") || ""}
              onChange={(e) =>
                applyToAllSets("weight", Math.min(5000, Number(e.target.value) || 0))
              }
              placeholder="0"
              className="w-full bg-transparent text-center text-base font-bold text-slate-800 outline-none"
            />
          </div>
        )}

        {vars.has("distance") && (
          <div className="flex min-w-18 flex-1 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {distanceUnit}
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={avgField(sets, "distance") || ""}
              onChange={(e) =>
                applyToAllSets("distance", Math.min(100, Number(e.target.value) || 0))
              }
              placeholder="0"
              className="w-full bg-transparent text-center text-base font-bold text-slate-800 outline-none"
            />
          </div>
        )}

        {vars.has("time") && (
          <div className="flex min-w-20 flex-1 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Time
            </span>
            <DurationPicker
              value={avgTime(sets)}
              onChange={(hms) => applyToAllSets("time", hms)}
            />
          </div>
        )}

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((p) => !p)}
          className="flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          {expanded ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Note */}
      {noteOpen && (
        <div className="border-t border-slate-100 px-4 py-3">
          <textarea
            value={item.note?.note_text ?? ""}
            onChange={(e) =>
              updateExercise({
                note: { id: item.note?.id ?? null, note_text: e.target.value },
              })
            }
            placeholder="Add a note for this exercise..."
            rows={2}
            maxLength={1000}
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-400/20"
          />
        </div>
      )}

      {/* Per-set detail */}
      {expanded && (
        <div className="border-t border-slate-100 p-3">
          <ExerciseSetsTable
            exercise={item}
            onUpdateSets={(newSets) => updateExercise({ sets: newSets })}
          />
        </div>
      )}
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────────────────

export function ExerciseList({
  items,
  onItemsChange,
  exercisesList,
  profileId,
  measurementSystem,
  onSelectExercise,
  isPaletteDragging,
  overItemId,
}: ExerciseListProps) {
  const updateItem = useCallback(
    (index: number, patch: Partial<SectionOrExercise>) => {
      const next = items.map((item, i) =>
        i === index ? ({ ...item, ...patch } as SectionOrExercise) : item,
      );
      onItemsChange(next);
    },
    [items, onItemsChange],
  );

  const deleteItem = useCallback(
    (index: number) => {
      const next = items.filter((_, i) => i !== index);
      onItemsChange(putNumbers(next));
    },
    [items, onItemsChange],
  );

  return (
    <div>
      {items.map((item, index) => (
        <div key={item.id}>
          {isPaletteDragging && overItemId === item.id && (
            <div className="relative mb-1 h-0.5 rounded-full bg-blue-400 pointer-events-none">
              <div className="absolute -left-1 -top-1.5 h-3 w-3 rounded-full bg-blue-400" />
            </div>
          )}
          <SortableItem id={item.id}>
            {item.type === "section" ? (
              <SectionRow
                item={item}
                onTitleChange={(title) => updateItem(index, { title })}
                onDelete={() => deleteItem(index)}
              />
            ) : (
              <ExerciseRow
                item={item}
                exercisesList={exercisesList}
                profileId={profileId}
                measurementSystem={measurementSystem}
                onUpdate={(patch) => updateItem(index, patch)}
                onDelete={() => deleteItem(index)}
                onSelectExercise={onSelectExercise}
              />
            )}
          </SortableItem>
        </div>
      ))}
    </div>
  );
}

// ── Export helpers for use in parent ─────────────────────────────────────────────

export { putNumbers, makeId, defaultSet };
