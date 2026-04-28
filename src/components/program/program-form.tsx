"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Loader2, X, ChevronLeft } from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useAccountMetrics,
  useProgramDetail,
  useCreateProgram,
  useUpdateProgram,
  useAccountWorkouts,
} from "@/hooks/use-programs";
import type { AccountWorkout, ProgramFormProps } from "@/types/programs";
import { ProgramMetricsInput } from "@/components/program/program-metrics-input";
import {
  ProgramFormSortableWorkoutRow,
  ProgramFormWorkoutRow,
} from "@/components/program/program-form-workout-rows";
import {
  PROGRAM_FORM_DEFAULT_VALUES,
  programFormSchema,
  type ProgramFormValues,
} from "@/types/program-form-schema";

// ── ProgramForm ────────────────────────────────────────────────────────────────

export function ProgramForm({ programId, duplicateId }: ProgramFormProps) {
  const router = useRouter();
  const mode =
    programId != null ? "edit" : duplicateId != null ? "duplicate" : "create";

  const [workoutSlots, setWorkoutSlots] = useState<
    { dndId: string; id: number; title: string }[]
  >([]);

  // ── Data ────────────────────────────────────────────────────────────────────
  const { data: metrics, isLoading: metricsLoading } = useAccountMetrics();
  const { data: programDetail, isLoading: detailLoading } = useProgramDetail(
    mode === "edit" ? programId : mode === "duplicate" ? duplicateId : null,
  );
  const { data: workoutsData } = useAccountWorkouts([], true);
  const allWorkouts: AccountWorkout[] = workoutsData?.workouts ?? [];

  const createProgram = useCreateProgram();
  const updateProgram = useUpdateProgram(programId);
  const isPending = createProgram.isPending || updateProgram.isPending;

  // ── Form ────────────────────────────────────────────────────────────────────
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProgramFormValues>({
    resolver: zodResolver(programFormSchema),
    defaultValues: PROGRAM_FORM_DEFAULT_VALUES,
  });

  // eslint-disable-next-line react-hooks/incompatible-library -- react-hook-form watch() for reactive options
  const visibility = watch("visibility");
  const watchedMetricIds = watch("primary_metric_ids") ?? [];

  // Reset form in create mode on mount
  useEffect(() => {
    if (mode === "create") {
      reset(PROGRAM_FORM_DEFAULT_VALUES);
      setWorkoutSlots([]);
    }
  }, [mode, reset]);

  // Sync workout slots → form field
  useEffect(() => {
    setValue(
      "workouts",
      workoutSlots.map((s) => s.id),
      { shouldValidate: workoutSlots.length > 0 },
    );
  }, [workoutSlots, setValue]);

  // Populate form in edit mode
  useEffect(() => {
    if ((mode === "edit" || mode === "duplicate") && programDetail) {
      reset({
        title: duplicateId
          ? `${programDetail?.title ?? ""} - duplicate`
          : (programDetail?.title ?? ""),
        duration: programDetail.duration,
        access: programDetail.access as "myself" | "share" | "share_groups",
        visibility: programDetail.visibility as "all" | "limited_future_days",
        future_days_limit: programDetail.future_days_limit,
        description: programDetail.description,
        primary_metric_ids: programDetail.primary_metrics.map((m) => m.metric_id),
        workouts: programDetail.workouts.map((w) => w.id),
      });
      setWorkoutSlots(
        programDetail.workouts.map((w) => ({
          dndId: "w-" + Math.random().toString(36).slice(2, 10),
          id: w.id,
          title: w.title,
        })),
      );
    }
  }, [mode, programDetail, reset]);

  // Clear future_days_limit when switching to "all"
  useEffect(() => {
    if (visibility === "all") {
      setValue("future_days_limit", null);
    }
  }, [visibility, setValue]);

  // ── Workout slot helpers ─────────────────────────────────────────────────────

  const workoutSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const handleWorkoutDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setWorkoutSlots((prev) => {
      const oldIdx = prev.findIndex((s) => s.dndId === active.id);
      const newIdx = prev.findIndex((s) => s.dndId === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      return arrayMove(prev, oldIdx, newIdx);
    });
  }, []);

  const addWorkoutSlot = () =>
    setWorkoutSlots((prev) => [
      ...prev,
      {
        dndId: "w-" + Math.random().toString(36).slice(2, 10),
        id: -Date.now(),
        title: "",
      },
    ]);

  const handleWorkoutSelect = (index: number, id: number, title: string) => {
    setWorkoutSlots((prev) =>
      prev.map((s, i) => (i === index ? { ...s, id, title } : s)),
    );
  };

  const removeWorkoutSlot = (index: number) =>
    setWorkoutSlots((prev) => prev.filter((_, i) => i !== index));

  // ── Submit ───────────────────────────────────────────────────────────────────

  const onSubmit = (values: ProgramFormValues) => {
    const payload = {
      title: values.title,
      duration: values.duration,
      access: values.access,
      visibility: values.visibility,
      future_days_limit:
        values.visibility === "limited_future_days"
          ? (values.future_days_limit ?? null)
          : null,
      description: values.description,
      primary_metric_ids: values.primary_metric_ids,
      workouts: values.workouts,
    };

    if (mode === "create" || mode === "duplicate") {
      createProgram.mutate(payload, { onSuccess: () => router.push("/programs") });
    } else {
      updateProgram.mutate(payload, { onSuccess: () => router.push("/programs") });
    }
  };

  const selectedWorkoutIds = workoutSlots.map((s) => s.id);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Page Header */}
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/programs")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {mode === "create" || mode === "duplicate"
                ? "Create Program"
                : "Edit Program"}
            </h1>
            <p className="text-xs text-slate-500">
              {mode === "create" || mode === "duplicate"
                ? "Fill in the details to create a new program."
                : "Update the program details below."}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-4 py-8 md:px-8 lg:px-10">
        <div className="mx-auto">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            {mode === "edit" && detailLoading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="relative">
                  <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="flex flex-col gap-5 p-6">
                  {/* Program Name */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Program Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      {...register("title")}
                      placeholder="e.g. 12-Week Strength Builder"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                    {errors.title && (
                      <p className="text-xs text-rose-500">{errors.title.message}</p>
                    )}
                  </div>

                  {/* Duration + Access */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Duration (weeks) <span className="text-rose-500">*</span>
                      </label>
                      <Controller
                        name="duration"
                        control={control}
                        render={({ field }) => (
                          <input
                            type="number"
                            min={0}
                            max={999}
                            placeholder="e.g. 12"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                              )
                            }
                            onBlur={field.onBlur}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        )}
                      />
                      {errors.duration && (
                        <p className="text-xs text-rose-500">
                          {errors.duration.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Access <span className="text-rose-500">*</span>
                      </label>
                      <select
                        {...register("access")}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="myself">Myself</option>
                        <option value="share">Shared with All Users</option>
                        <option value="share_groups">Shared with Groups</option>
                      </select>
                      {errors.access && (
                        <p className="text-xs text-rose-500">{errors.access.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Visibility */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Visibility <span className="text-rose-500">*</span>
                    </label>
                    <select
                      {...register("visibility")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="all">Profiles can see all workouts</option>
                      <option value="limited_future_days">
                        Profiles can see past and future workouts (limited)
                      </option>
                    </select>
                    {errors.visibility && (
                      <p className="text-xs text-rose-500">
                        {errors.visibility.message}
                      </p>
                    )}
                  </div>

                  {/* Future days limit — conditional */}
                  {visibility === "limited_future_days" && (
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Future Days Limit <span className="text-rose-500">*</span>
                      </label>
                      <Controller
                        name="future_days_limit"
                        control={control}
                        render={({ field }) => (
                          <input
                            type="number"
                            min={0}
                            max={999}
                            placeholder="e.g. 7"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value === "" ? null : Number(e.target.value),
                              )
                            }
                            onBlur={field.onBlur}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        )}
                      />
                      {errors.future_days_limit && (
                        <p className="text-xs text-rose-500">
                          {errors.future_days_limit.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Description <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      {...register("description")}
                      rows={3}
                      placeholder="Describe the program goals, structure, and target audience..."
                      className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                    {errors.description && (
                      <p className="text-xs text-rose-500">
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* Primary Metrics */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Assign Primary Metric(s) <span className="text-rose-500">*</span>
                    </label>
                    {metricsLoading ? (
                      <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading metrics...
                      </div>
                    ) : (
                      <ProgramMetricsInput
                        metrics={metrics ?? []}
                        selected={watchedMetricIds}
                        onChange={(ids) =>
                          setValue("primary_metric_ids", ids, { shouldValidate: true })
                        }
                        error={errors.primary_metric_ids?.message}
                      />
                    )}
                  </div>

                  {/* Workouts */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-slate-700">
                        Workouts <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={addWorkoutSlot}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Workout
                      </button>
                    </div>

                    {workoutSlots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center">
                        <p className="text-sm text-slate-400">No workouts added yet.</p>
                        <button
                          type="button"
                          onClick={addWorkoutSlot}
                          className="mt-2 text-sm font-medium text-blue-600 hover:underline"
                        >
                          Add your first workout
                        </button>
                      </div>
                    ) : (
                      <DndContext
                        sensors={workoutSensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleWorkoutDragEnd}
                      >
                        <SortableContext
                          items={workoutSlots.map((s) => s.dndId)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="flex flex-col gap-2">
                            {workoutSlots.map((slot, index) => (
                              <ProgramFormSortableWorkoutRow
                                key={slot.dndId}
                                dndId={slot.dndId}
                              >
                                {(listeners) => (
                                  <ProgramFormWorkoutRow
                                    index={index}
                                    workoutId={slot.id}
                                    title={slot.title}
                                    allWorkouts={allWorkouts}
                                    selectedIds={selectedWorkoutIds}
                                    onSelect={handleWorkoutSelect}
                                    onRemove={removeWorkoutSlot}
                                    dragListeners={listeners}
                                  />
                                )}
                              </ProgramFormSortableWorkoutRow>
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                    )}

                    {errors.workouts && (
                      <p className="text-xs text-rose-500">{errors.workouts.message}</p>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 rounded-b-3xl border-t border-slate-100 bg-slate-50/60 px-6 py-4">
                  <button
                    type="button"
                    onClick={() => router.push("/programs")}
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                  >
                    {isPending
                      ? "Saving..."
                      : mode === "create"
                        ? "Create Program"
                        : "Save Program"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
