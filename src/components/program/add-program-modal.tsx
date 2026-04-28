"use client";

import { useState } from "react";
import { useProgramsTree, useAddPrograms } from "@/hooks/use-programs";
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
import type { AddProgramModalProps, ProgramTreeItem } from "@/types/programs";
import { Loader2, ChevronRight as ExpandIcon, Dumbbell } from "lucide-react";

export function AddProgramModal({ open, onClose, profileId }: AddProgramModalProps) {
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [selectedWorkouts, setSelectedWorkouts] = useState<Record<string, number[]>>(
    {},
  );

  const { data: userData } = useUser(open);
  const currentUserId = userData?.data?.id ?? null;
  const creatorIds = tab === "mine" && currentUserId != null ? [currentUserId] : [];

  const { data: treeData, isLoading } = useProgramsTree(profileId, creatorIds, open);
  const addMutation = useAddPrograms(profileId);
  let programs: ProgramTreeItem[] = treeData?.programs ?? [];

  // Hide "Unattached" group when viewing "My Programs"
  if (tab === "mine") {
    programs = programs.filter((p) => p.id !== null);
  }

  function programKey(id: number | null): string {
    return id === null ? "null" : String(id);
  }

  function toggleExpand(key: string) {
    setExpanded((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  }

  function toggleWorkout(key: string, index: number) {
    setSelectedWorkouts((prev) => {
      const current = prev[key] ?? [];
      const next = current.includes(index)
        ? current.filter((x) => x !== index)
        : [...current, index];
      return { ...prev, [key]: next };
    });
  }

  function toggleAllWorkouts(program: ProgramTreeItem) {
    const key = programKey(program.id);
    const available = program.workouts
      .map((_, i) => i)
      .filter((i) => !program.workouts[i].is_attached);
    const current = selectedWorkouts[key] ?? [];
    const allSel = available.length > 0 && available.every((i) => current.includes(i));
    setSelectedWorkouts((prev) => ({ ...prev, [key]: allSel ? [] : available }));
  }

  function handleSubmit() {
    const payload = programs
      .map((program) => {
        const key = programKey(program.id);
        const sel = selectedWorkouts[key] ?? [];
        return {
          id: program.id,
          title: program.title,
          checked: true,
          workouts: program.workouts
            .map((w, i) => ({ w, i }))
            .filter(({ w, i }) => !w.is_attached && sel.includes(i))
            .map(({ w }) => ({ id: w.id })),
        };
      })
      .filter((p) => p.workouts.length > 0);
    if (payload.length === 0) return;
    addMutation.mutate(
      { is_unattach_enabled: false, programs: payload },
      {
        onSuccess: () => {
          setSelectedWorkouts({});
          setExpanded([]);
          onClose();
        },
      },
    );
  }

  const totalSelected = Object.values(selectedWorkouts).reduce(
    (sum, ids) => sum + ids.length,
    0,
  );

  return (
    <ResponsiveModal open={open} onOpenChange={(v) => !v && onClose()}>
      <ResponsiveModalContent className="sm:max-w-xl">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Dumbbell className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Add Program</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Select workouts from a program to assign to this profile.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="border-b border-slate-100 px-4 sm:px-0">
          <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
            {(["all", "mine"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setSelectedWorkouts({});
                  setExpanded([]);
                }}
                className={cn(
                  "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200",
                  tab === t
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                )}
              >
                {t === "all" ? "All Programs" : "My Programs"}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[55vh] overflow-y-auto px-4 py-3 sm:px-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : programs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <Dumbbell className="h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">No programs found.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {programs.map((program) => {
                const key = programKey(program.id);
                const isExpanded = expanded.includes(key);
                const workoutSel = selectedWorkouts[key] ?? [];
                const available = program.workouts
                  .map((_, i) => i)
                  .filter((i) => !program.workouts[i].is_attached);
                const allSel =
                  available.length > 0 &&
                  available.every((i) => workoutSel.includes(i));
                return (
                  <div
                    key={key}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    <button
                      onClick={() => toggleExpand(key)}
                      className="flex w-full items-center justify-between gap-2 bg-slate-50 px-4 py-3 text-left transition-colors hover:bg-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        {available.length > 0 && (
                          <input
                            type="checkbox"
                            checked={allSel}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleAllWorkouts(program)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600"
                          />
                        )}
                        <span className="font-semibold text-slate-800">
                          {program.title}
                        </span>
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                          {program.workouts.length}
                        </span>
                      </div>
                      <ExpandIcon
                        className={cn(
                          "h-4 w-4 shrink-0 text-slate-400 transition-transform",
                          isExpanded && "rotate-90",
                        )}
                      />
                    </button>
                    {isExpanded && (
                      <div className="divide-y divide-slate-100">
                        {program.workouts.length === 0 ? (
                          <p className="px-4 py-3 text-sm text-slate-400">
                            No workouts in this program.
                          </p>
                        ) : (
                          program.workouts.map((workout, wi) => (
                            <div
                              key={`${workout.id}-${wi}`}
                              className={cn(
                                "flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors",
                                workout.is_attached
                                  ? "cursor-default opacity-50"
                                  : "hover:bg-blue-50/40",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={workout.is_attached || workoutSel.includes(wi)}
                                disabled={workout.is_attached}
                                onChange={() =>
                                  !workout.is_attached && toggleWorkout(key, wi)
                                }
                                className="h-4 w-4 rounded border-slate-300 text-blue-600"
                              />
                              <span className="text-sm text-slate-700">
                                {workout.title}
                              </span>
                              {workout.is_attached && (
                                <span className="ml-auto text-[10px] font-medium text-slate-400">
                                  Already added
                                </span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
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
            disabled={totalSelected === 0 || addMutation.isPending}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {addMutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Adding...
              </span>
            ) : totalSelected > 0 ? (
              `Add ${totalSelected} Workout${totalSelected !== 1 ? "s" : ""}`
            ) : (
              "Add"
            )}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
