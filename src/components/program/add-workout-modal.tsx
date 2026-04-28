"use client";

import { useState } from "react";
import { useAccountWorkouts, useAddPrograms } from "@/hooks/use-programs";
import { useUser } from "@/hooks/use-user";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { cn } from "@/lib/utils";
import type { AddWorkoutModalProps } from "@/types/programs";
import { Loader2, Search, CheckCircle2, Dumbbell } from "lucide-react";

export function AddWorkoutModal({ open, onClose, profileId }: AddWorkoutModalProps) {
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [selected, setSelected] = useState<number[]>([]);
  const [workoutSearch, setWorkoutSearch] = useState("");

  const { data: userData } = useUser(open);
  const currentUserId = userData?.data?.id ?? null;
  const creatorIds = tab === "mine" && currentUserId != null ? [currentUserId] : [];

  const { data: workoutsData, isLoading } = useAccountWorkouts(creatorIds, open);
  const addMutation = useAddPrograms(profileId);

  const workouts = (workoutsData?.workouts ?? []).filter((w) =>
    w.title.toLowerCase().includes(workoutSearch.toLowerCase()),
  );
  const allSelected =
    workouts.length > 0 && workouts.every((w) => selected.includes(w.id));

  function toggleOne(wId: number) {
    setSelected((prev) =>
      prev.includes(wId) ? prev.filter((x) => x !== wId) : [...prev, wId],
    );
  }

  function handleSubmit() {
    if (selected.length === 0) return;
    addMutation.mutate(
      {
        is_unattach_enabled: false,
        programs: [
          {
            id: null,
            title: "",
            checked: true,
            workouts: selected.map((wId) => ({ id: wId })),
          },
        ],
      },
      {
        onSuccess: () => {
          setSelected([]);
          setWorkoutSearch("");
          onClose();
        },
      },
    );
  }

  return (
    <ResponsiveModal open={open} onOpenChange={(v) => !v && onClose()}>
      <ResponsiveModalContent className="sm:max-w-md">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Add Workout</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Select workouts to assign directly to this profile.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="border-b border-slate-100 px-4 sm:px-0">
          <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
            {(["all", "mine"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setSelected([]);
                }}
                className={cn(
                  "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200",
                  tab === t
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                )}
              >
                {t === "all" ? "All Workouts" : "My Workouts"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 px-4 pt-3 sm:px-0">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search workouts..."
              value={workoutSearch}
              onChange={(e) => setWorkoutSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          {workouts.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() =>
                  setSelected(allSelected ? [] : workouts.map((w) => w.id))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span className="text-sm font-medium text-slate-600">
                Select all ({workouts.length})
              </span>
            </label>
          )}
        </div>

        <div className="max-h-[45vh] overflow-y-auto px-4 pb-2 sm:px-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : workouts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Dumbbell className="h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">No workouts found.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {workouts.map((workout) => (
                <div
                  key={workout.id}
                  className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-blue-50/40"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(workout.id)}
                    onChange={() => toggleOne(workout.id)}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {workout.title}
                    </p>
                    {workout.program && (
                      <p className="truncate text-xs text-slate-400">
                        {workout.program}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {workout.created_by}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selected.length === 0 || addMutation.isPending}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {addMutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Adding...
              </span>
            ) : selected.length > 0 ? (
              `Add ${selected.length} Workout${selected.length !== 1 ? "s" : ""}`
            ) : (
              "Add"
            )}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
