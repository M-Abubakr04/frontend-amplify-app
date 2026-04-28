"use client";

import type {
  DistanceUnit,
  ExerciseSetsTableProps,
  WeightUnit,
  WorkoutExerciseItem,
  WorkoutSet,
} from "@/types/workouts";
import {
  EXERCISE_SETS_DISTANCE_UNITS,
  EXERCISE_SETS_MAX_SETS,
  EXERCISE_SETS_WEIGHT_UNITS,
} from "@/types/workouts";

export type { ExerciseSetsTableProps } from "@/types/workouts";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { DurationPicker } from "./duration-picker";

export function ExerciseSetsTable({ exercise, onUpdateSets }: ExerciseSetsTableProps) {
  const sets = useMemo(() => exercise.sets ?? [], [exercise.sets]);
  const vars = new Set(exercise.variables ?? []);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [openUnit, setOpenUnit] = useState<"weight" | "distance" | null>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenUnit(null);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const updateSet = useCallback(
    (index: number, patch: Partial<WorkoutSet>) => {
      onUpdateSets(sets.map((s, i) => (i === index ? { ...s, ...patch } : s)));
    },
    [sets, onUpdateSets],
  );

  const changeUnitForAll = useCallback(
    (field: "weight_unit" | "distance_unit", value: WeightUnit | DistanceUnit) => {
      onUpdateSets(sets.map((s) => ({ ...s, [field]: value })));
      setOpenUnit(null);
    },
    [sets, onUpdateSets],
  );

  const handleAddSet = useCallback(() => {
    if (sets.length >= EXERCISE_SETS_MAX_SETS) return;
    const last = sets[sets.length - 1];
    const newSet: WorkoutSet = last
      ? { ...last, completed: false }
      : {
          reps: 0,
          weight: 0,
          weight_unit: "lbs",
          distance: 0,
          distance_unit: "km",
          time: "00:00:00",
          completed: false,
        };
    onUpdateSets([...sets, newSet]);
  }, [sets, onUpdateSets]);

  const handleDeleteSet = useCallback(
    (index: number) => {
      if (sets.length <= 1) return;
      onUpdateSets(sets.filter((_, i) => i !== index));
    },
    [sets, onUpdateSets],
  );

  const currentWeightUnit = sets[0]?.weight_unit ?? "lbs";
  const currentDistanceUnit = sets[0]?.distance_unit ?? "km";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50">
      {/* Unit toggles */}
      {(vars.has("weight") || vars.has("distance")) && (
        <div
          ref={dropdownRef}
          className="flex flex-wrap gap-2 border-b border-slate-100 bg-white px-3 py-2.5"
        >
          {vars.has("weight") && (
            <div className="relative">
              <button
                onClick={() => setOpenUnit(openUnit === "weight" ? null : "weight")}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Weight
                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                  {currentWeightUnit}
                </span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {openUnit === "weight" && (
                <div className="absolute left-0 top-full z-10 mt-1 min-w-16 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {EXERCISE_SETS_WEIGHT_UNITS.map((u) => (
                    <button
                      key={u}
                      onClick={() => changeUnitForAll("weight_unit", u)}
                      className={`block w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-blue-50 ${u === currentWeightUnit ? "font-bold text-blue-600" : "text-slate-700"}`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {vars.has("distance") && (
            <div className="relative">
              <button
                onClick={() => setOpenUnit(openUnit === "distance" ? null : "distance")}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Distance
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {currentDistanceUnit}
                </span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {openUnit === "distance" && (
                <div className="absolute left-0 top-full z-10 mt-1 min-w-16 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {EXERCISE_SETS_DISTANCE_UNITS.map((u) => (
                    <button
                      key={u}
                      onClick={() => changeUnitForAll("distance_unit", u)}
                      className={`block w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-blue-50 ${u === currentDistanceUnit ? "font-bold text-blue-600" : "text-slate-700"}`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Set rows */}
      {sets.map((set, idx) => (
        <div
          key={idx}
          className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5 last:border-b-0"
        >
          {/* Set number badge */}
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
            {idx + 1}
          </span>

          {/* Input fields */}
          <div className="flex flex-1 flex-wrap gap-1.5">
            {vars.has("reps") && (
              <div className="flex min-w-14 flex-1 flex-col items-center rounded-xl border border-slate-200 bg-white px-2 py-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Reps
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={set.reps || ""}
                  onChange={(e) =>
                    updateSet(idx, {
                      reps: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  placeholder="0"
                  className="w-full bg-transparent text-center text-sm font-bold text-slate-800 outline-none"
                />
              </div>
            )}
            {vars.has("weight") && (
              <div className="flex min-w-14 flex-1 flex-col items-center rounded-xl border border-slate-200 bg-white px-2 py-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  {currentWeightUnit}
                </span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step="0.01"
                  value={set.weight || ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (/^\d*\.?\d{0,2}$/.test(raw)) {
                      updateSet(idx, { weight: Math.min(5000, Number(raw) || 0) });
                    }
                  }}
                  onBlur={(e) => {
                    if (!e.target.value) updateSet(idx, { weight: 0 });
                  }}
                  placeholder="0"
                  className="w-full bg-transparent text-center text-sm font-bold text-slate-800 outline-none"
                />
              </div>
            )}
            {vars.has("distance") && (
              <div className="flex min-w-14 flex-1 flex-col items-center rounded-xl border border-slate-200 bg-white px-2 py-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  {currentDistanceUnit}
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={set.distance || ""}
                  onChange={(e) =>
                    updateSet(idx, {
                      distance: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  placeholder="0"
                  className="w-full bg-transparent text-center text-sm font-bold text-slate-800 outline-none"
                />
              </div>
            )}
            {vars.has("time") && (
              <div className="flex min-w-32 flex-1 flex-col items-center rounded-xl border border-slate-200 bg-white px-2 py-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Duration
                </span>
                <DurationPicker
                  value={set.time ?? "00:00:00"}
                  onChange={(hms) => updateSet(idx, { time: hms })}
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-0.5">
            {sets.length > 1 && (
              <button
                onClick={() => handleDeleteSet(idx)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ))}

      {/* Add set */}
      {sets.length < EXERCISE_SETS_MAX_SETS && (
        <button
          onClick={handleAddSet}
          className="flex w-full items-center justify-center gap-2 border-t border-slate-100 py-3.5 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50/50"
        >
          <Plus className="h-4 w-4" />
          Add Set
        </button>
      )}
    </div>
  );
}
