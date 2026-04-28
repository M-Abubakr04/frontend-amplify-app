"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  Dumbbell,
  LayoutList,
  Loader2,
  Plus,
  PlusCircle,
  Save,
} from "lucide-react";
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useAccount } from "@/hooks/use-account";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useQueryClient } from "@tanstack/react-query";
import {
  useExercisesDropdown,
  useFetchWorkout,
  useFetchProgramWorkout,
  useCreateWorkout,
  useEditWorkout,
  useCloneWorkout,
  useCompleteWorkout,
  fetchExerciseNotes,
  createNote,
  updateNote,
  deleteNote,
} from "@/hooks/use-workouts";
import { useCreateExercise, useUploadFile } from "@/hooks/use-exercises";
import {
  WORKOUT_FORM_PALETTE_ITEMS,
  type SectionOrExercise,
  type WorkoutDetailData,
  type WorkoutExerciseItem,
  type WorkoutFormProps,
  type WorkoutSectionItem,
  type WorkoutSubmitPayload,
} from "@/types/workouts";
import { flatItemsFromWorkoutDetailData } from "@/lib/workout-form-parse";

export type { WorkoutFormProps } from "@/types/workouts";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { ExerciseForm } from "@/components/exercises/ExerciseForm";
import { ExerciseList } from "./exercise-list";
import { putNumbers, makeId } from "@/lib/workout-exercise-list";
import { ExerciseDetailPanel } from "./exercise-detail-panel";
import { apiDateToInput, inputDateToApi } from "@/lib/date-utils";

// ── Palette ──────────────────────────────────────────────────────────────────────

function WorkoutPalettePill({
  type,
  label,
  Icon,
  color,
  bg,
  onAdd,
}: {
  type: string;
  label: string;
  Icon: React.FC<{ className?: string }>;
  color: string;
  bg: string;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: `palette-${type}`,
    data: { isPalette: true, paletteType: type },
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      style={{ opacity: isDragging ? 0.35 : 1 }}
      className="select-none touch-none"
    >
      <div
        {...listeners}
        style={{
          backgroundColor: bg,
          borderColor: color + "44",
          color,
          cursor: "grab",
        }}
        className="inline-flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:shadow-sm active:cursor-grabbing select-none"
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
        <button
          type="button"
          onClick={onAdd}
          title={`Add ${label}`}
          style={{ color }}
          className="ml-auto cursor-pointer opacity-70 hover:opacity-100"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function WorkoutOverlayPill({ type }: { type: "section" | "exercise" }) {
  const meta = WORKOUT_FORM_PALETTE_ITEMS.find((p) => p.type === type)!;
  const { Icon } = meta;
  return (
    <div
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.color + "55",
        color: meta.color,
        boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
        transform: "rotate(2deg) scale(1.04)",
        cursor: "grabbing",
      }}
      className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium select-none"
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {meta.label}
    </div>
  );
}

function EndDropZone({ active }: { active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: "end-drop-zone" });
  return (
    <div ref={setNodeRef} className="flex h-6 items-center">
      <div
        className="relative w-full transition-all duration-150"
        style={{ opacity: active || isOver ? 1 : 0 }}
      >
        <div className="h-0.5 w-full rounded-full bg-blue-400" />
        <div className="absolute -left-1 -top-1.5 h-3 w-3 rounded-full bg-blue-400" />
      </div>
    </div>
  );
}

function CanvasDropZone({ isPaletteDragging }: { isPaletteDragging: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: "workout-canvas" });
  return (
    <div
      ref={setNodeRef}
      style={{
        borderColor: isPaletteDragging && isOver ? "#60a5fa" : "#cbd5e1",
        backgroundColor: isPaletteDragging && isOver ? "#eff6ff" : "#f8fafc",
        transition: "border-color 0.15s, background-color 0.15s",
      }}
      className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed py-12 text-center"
    >
      {isPaletteDragging && isOver ? (
        <>
          <PlusCircle className="h-8 w-8 text-blue-400" />
          <p className="text-sm font-semibold text-blue-500">Drop to add</p>
        </>
      ) : (
        <>
          <div className="rounded-full bg-white p-4">
            <LayoutList className="h-8 w-8 text-slate-300" />
          </div>
          <p className="text-sm text-slate-500">
            No exercises added yet. Drag elements or click&nbsp;+
          </p>
        </>
      )}
    </div>
  );
}

// ── Component ───────────────────────────────────────────────────────────────────

export function WorkoutForm({
  mode,
  profileId,
  workoutId = null,
  programId = null,
  duplicateId,
}: WorkoutFormProps) {
  const router = useRouter();

  // ── Form state ──────────────────────────────────────────────────────────────
  const [title, setTitle] = useState("");
  const [time, setTime] = useState<string>("");
  const [description, setDescription] = useState("");
  const [access, setAccess] = useState<"myself" | "share" | "share_groups">("myself");
  const [completedDate, setCompletedDate] = useState<string>("");
  const [items, setItems] = useState<SectionOrExercise[]>([]);
  const [cloner, setCloner] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState<number | null>(null);
  const [saveDropdownOpen, setSaveDropdownOpen] = useState(false);
  const [createExOpen, setCreateExOpen] = useState(false);
  const [activePaletteType, setActivePaletteType] = useState<
    "section" | "exercise" | null
  >(null);
  const [overItemId, setOverItemId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Original exercises for note diffing
  const originalExercisesRef = useRef<WorkoutExerciseItem[]>([]);

  // ── Data hooks ──────────────────────────────────────────────────────────────
  const isMobile = useIsMobile();
  const { data: accountData } = useAccount();
  const measurementSystem = accountData?.data?.measurement_system ?? "imperial";

  const { data: exercisesData } = useExercisesDropdown();
  const exercisesList = useMemo(() => exercisesData?.exercises ?? [], [exercisesData]);

  // Fetch workout for edit
  const { data: workoutData, isLoading: workoutLoading } = useFetchWorkout(
    duplicateId && !profileId
      ? duplicateId
      : mode === "edit" && !programId
        ? workoutId
        : null,
  );
  const { data: programWorkoutData, isLoading: programWorkoutLoading } =
    useFetchProgramWorkout(
      (mode === "edit" && programId && profileId) || (duplicateId && profileId)
        ? profileId
        : null,
      duplicateId ? duplicateId : programId,
    );

  const isLoading =
    (mode === "edit" && (workoutLoading || programWorkoutLoading)) ||
    (!!duplicateId && workoutLoading);

  // Mutations
  const createMutation = useCreateWorkout(profileId);
  const editMutation = useEditWorkout(profileId, programId);
  const cloneMutation = useCloneWorkout(profileId);
  const completeMutation = useCompleteWorkout(profileId);

  // Create-exercise-in-modal hooks
  const queryClient = useQueryClient();
  const createExerciseMutation = useCreateExercise();
  const uploadFileMutation = useUploadFile();

  const handleCreateExerciseSubmit = useCallback(
    async (
      payload: Parameters<typeof createExerciseMutation.mutateAsync>[0],
      screenshotFile: File | null,
    ) => {
      let fileId: number | undefined;
      if (screenshotFile) {
        const uploadRes = await uploadFileMutation.mutateAsync(screenshotFile);
        fileId = (uploadRes as { id: number }).id;
      }
      await createExerciseMutation.mutateAsync({
        ...payload,
        ...(fileId && { file_id: fileId }),
      });
      queryClient.invalidateQueries({ queryKey: ["exercises-dropdown"] });
      setCreateExOpen(false);
    },
    [createExerciseMutation, uploadFileMutation, queryClient],
  );

  // ── DnD palette ─────────────────────────────────────────────────────────────
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDndStart = useCallback((event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.isPalette) setActivePaletteType(data.paletteType);
  }, []);

  const handleDndOver = useCallback((event: DragOverEvent) => {
    if (!event.active.data.current?.isPalette) return;
    const { over } = event;
    const overId = over ? String(over.id) : null;
    if (
      !overId ||
      overId === "end-drop-zone" ||
      overId === "workout-canvas" ||
      overId.startsWith("palette-")
    ) {
      setOverItemId(null);
    } else {
      setOverItemId(overId);
    }
  }, []);

  const handleDndEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActivePaletteType(null);
    setOverItemId(null);
    const activeData = active.data.current;

    if (activeData?.isPalette) {
      if (!over) return;
      const type = activeData.paletteType as "section" | "exercise";
      const overId = String(over.id);
      const isEndZone =
        overId === "end-drop-zone" ||
        overId === "workout-canvas" ||
        overId.startsWith("palette-");
      setItems((prev) => {
        const overIdx = isEndZone ? -1 : prev.findIndex((i) => i.id === overId);
        const insertAt = overIdx >= 0 ? overIdx : prev.length;
        const next = [...prev];
        if (type === "section") {
          const section: WorkoutSectionItem = {
            id: makeId(),
            type: "section",
            title: "",
            order: 0,
            hasError: false,
            touched: false,
            errorText: "",
          };
          next.splice(insertAt, 0, section);
        } else {
          const lastEx = [...prev].reverse().find((i) => i.type === "exercise") as
            | WorkoutExerciseItem
            | undefined;
          const num = lastEx ? lastEx.number + 1 : 1;
          const exercise: WorkoutExerciseItem = {
            id: makeId(),
            type: "exercise",
            number: num,
            hasError: false,
            touched: false,
            errorText: "",
          };
          next.splice(insertAt, 0, exercise);
        }
        return putNumbers(next);
      });
      return;
    }

    // Reorder existing items
    if (!over || active.id === over.id) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    setItems((prev) => {
      const oldIdx = prev.findIndex((i) => i.id === activeId);
      const newIdx = prev.findIndex((i) => i.id === overId);
      if (oldIdx === -1 || newIdx === -1) return prev;
      return putNumbers(arrayMove(prev, oldIdx, newIdx));
    });
  }, []);

  // ── Parse workout data into form state ──────────────────────────────────────
  useEffect(() => {
    const data = workoutData?.data ?? programWorkoutData?.data;
    if (!data) return;
    if (mode !== "edit" && !duplicateId) return; // only run for edit or duplicate

    setTitle(duplicateId ? `${data.title ?? ""} - duplicate` : (data.title ?? ""));
    setTime(data.time != null ? String(data.time) : "");
    setDescription(data.description ?? "");
    if (data.access === "share" || data.access === "share_groups") {
      setAccess(data.access);
    } else {
      setAccess("myself");
    }

    // Don't carry over completed date on duplicate
    if (!duplicateId) {
      setCompletedDate(apiDateToInput(data.completed_date));
    }

    setCloner(duplicateId ? null : data.cloner); // duplicate starts fresh

    const parsed = flatItemsFromWorkoutDetailData(data as WorkoutDetailData);
    const numbered = putNumbers(parsed);
    setItems(numbered);

    const firstExercise = numbered.find(
      (i): i is WorkoutExerciseItem =>
        i.type === "exercise" && !i.id.startsWith("drag-"),
    );
    if (firstExercise) setSelectedExerciseId(Number(firstExercise.id));

    const existingExercises = numbered.filter(
      (i): i is WorkoutExerciseItem =>
        i.type === "exercise" && !!i.variables && !i.id.startsWith("drag-"),
    );
    originalExercisesRef.current = existingExercises;

    if (existingExercises.length > 0 && profileId) {
      Promise.all(
        existingExercises.map(async (ex) => ({
          id: ex.id,
          note: await fetchExerciseNotes(profileId, Number(ex.id)),
        })),
      ).then((results) => {
        setItems((prev) =>
          prev.map((item) => {
            if (item.type !== "exercise") return item;
            const found = results.find((r) => r.id === item.id);
            if (!found?.note) return item;
            return {
              ...item,
              note: { id: found.note.id, note_text: found.note.note_text },
            } as WorkoutExerciseItem;
          }),
        );
        originalExercisesRef.current = existingExercises.map((ex) => {
          const found = results.find((r) => r.id === ex.id);
          if (!found?.note) return ex;
          return {
            ...ex,
            note: { id: found.note.id, note_text: found.note.note_text },
          };
        });
      });
    }
  }, [workoutData, programWorkoutData, mode, duplicateId, profileId]);

  // ── Close dropdown on outside click ─────────────────────────────────────────
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSaveDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Add section / exercise ──────────────────────────────────────────────────
  const handleAddSection = useCallback(() => {
    const section: WorkoutSectionItem = {
      id: makeId(),
      type: "section",
      title: "",
      order: 0,
      hasError: false,
      touched: false,
      errorText: "",
    };
    setItems((prev) => [...prev, section]);
  }, []);

  const handleAddExercise = useCallback(() => {
    const lastExercise = [...items].reverse().find((i) => i.type === "exercise") as
      | WorkoutExerciseItem
      | undefined;
    const num = lastExercise ? lastExercise.number + 1 : 1;

    const exercise: WorkoutExerciseItem = {
      id: makeId(),
      type: "exercise",
      number: num,
      hasError: false,
      touched: false,
      errorText: "",
    };
    setItems((prev) => putNumbers([...prev, exercise]));
  }, [items]);

  // ── Build submit payload ──────────────────────────────────────────────────
  const buildPayload = useCallback((): WorkoutSubmitPayload | null => {
    if (!title.trim() || title.trim().length < 2) {
      toast.error("Workout name must be at least 2 characters.");
      return null;
    }

    const exercisesBeforeSections: WorkoutSubmitPayload["exercises"] = [];
    const sections: WorkoutSubmitPayload["sections"] = [];
    let currentSection: WorkoutSubmitPayload["sections"][number] | null = null;
    let order = 1;

    for (const item of items) {
      if (item.type === "section") {
        // Skip sections with empty title
        if (!item.title.trim()) continue;
        currentSection = {
          id: item.id.startsWith("drag-") ? null : Number(item.id),
          title: item.title,
          order: order++,
          exercises: [],
        };
        sections.push(currentSection);
      } else if (item.type === "exercise" && item.variables && item.sets?.length) {
        const exercisePayload = {
          id: Number(item.id),
          order: order++,
          sets: item.sets.map((s) => ({
            ...(s.id !== undefined && { id: s.id }),
            reps: s.reps,
            weight: s.weight,
            weight_unit: s.weight_unit,
            distance: s.distance,
            distance_unit: s.distance_unit,
            time: s.time,
          })),
        };
        if (currentSection) {
          currentSection.exercises.push(exercisePayload);
        } else {
          exercisesBeforeSections.push(exercisePayload);
        }
      }
    }

    return {
      title: title.trim(),
      time: time ? Number(time) : null,
      description: description.trim() || null,
      access: profileId ? "myself" : access,
      cloner_id: profileId ?? null,
      ...(mode === "edit" &&
        completedDate && { completed_date: inputDateToApi(completedDate) }),
      exercises: exercisesBeforeSections,
      sections,
    };
  }, [title, time, description, access, completedDate, items, profileId, mode]);

  // ── Save notes (only in profile context) ──────────────────────────────────
  const saveNotes = useCallback(async () => {
    if (!profileId) return;

    const originals = originalExercisesRef.current;
    const currentExercises = items.filter(
      (i): i is WorkoutExerciseItem => i.type === "exercise" && !!i.variables,
    );
    const today = new Date().toISOString().split("T")[0];

    for (const ex of currentExercises) {
      const exerciseId = Number(ex.id);
      if (isNaN(exerciseId) || exerciseId <= 0) continue;

      const original = originals.find((o) => o.id === ex.id);
      const noteText = ex.note?.note_text?.trim() ?? "";
      const noteId = ex.note?.id ?? null;
      const originalText = original?.note?.note_text?.trim() ?? "";

      if (noteText && !noteId) {
        await createNote(profileId, {
          exercise_id: exerciseId,
          note_text: noteText,
          note_date: today,
        });
      } else if (noteText && noteId && noteText !== originalText) {
        await updateNote(profileId, {
          id: noteId,
          exercise_id: exerciseId,
          note_text: noteText,
          note_date: today,
        });
      } else if (!noteText && noteId) {
        await deleteNote(profileId, noteId);
      }
    }
  }, [items, profileId]);

  // ── Submit handlers ───────────────────────────────────────────────────────
  const handleSave = useCallback(
    async (complete = false) => {
      const payload = buildPayload();
      if (!payload) return;

      setSaving(true);
      setSaveDropdownOpen(false);

      try {
        if (mode === "create") {
          await createMutation.mutateAsync(payload);
          try {
            await saveNotes();
          } catch {
            /* note errors don't block navigation */
          }
        } else if (mode === "edit") {
          if (!workoutId) {
            toast.error("Missing workout ID.");
            return;
          }

          // Determine if we need to clone (edit from library for first time)
          const isEditFromLibrary = !cloner && programId;
          const isAlreadyCloned = !!cloner;

          if (isEditFromLibrary) {
            // Clone the workout (untie from library)
            await cloneMutation.mutateAsync({
              assignmentId: programId,
              data: payload,
              isUntie: true,
            });
          } else if (isAlreadyCloned || programId) {
            // Edit the already-cloned workout
            await editMutation.mutateAsync({ workoutId, data: payload });
          } else {
            // Direct workout edit (no program context)
            await editMutation.mutateAsync({ workoutId, data: payload });
          }

          try {
            await saveNotes();
          } catch {
            /* note errors don't block navigation */
          }

          if (complete && programId) {
            await completeMutation.mutateAsync([programId]);
          }
        }

        const backUrl = profileId ? `/profile/${profileId}/program` : "/workouts";
        router.push(backUrl);
      } catch {
        // Error toast handled by mutation hooks
      } finally {
        setSaving(false);
      }
    },
    [
      mode,
      buildPayload,
      saveNotes,
      createMutation,
      editMutation,
      cloneMutation,
      completeMutation,
      workoutId,
      programId,
      profileId,
      cloner,
      router,
    ],
  );

  // ── Render ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
        <p className="animate-pulse text-sm font-medium text-slate-500">
          Loading workout...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() =>
            router.push(profileId ? `/profile/${profileId}/program` : "/workouts")
          }
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-bold text-slate-900 sm:text-lg">
            {mode === "create" ? "Create Workout" : "Edit Workout"}
          </h1>
          <p className="text-xs text-slate-500">
            {mode === "create"
              ? "Fill in the details to create a new workout."
              : "Update the workout details below."}
          </p>
        </div>
      </div>

      {/* Two-column layout: all content | exercise detail panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left column — form fields + exercises */}
        <div className="flex flex-col gap-5">
          {/* Form fields card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-4">
              {/* Title */}
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">
                  Workout Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                  placeholder="e.g. Upper Body Strength"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {/* Duration + Completed Date / Access */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                {profileId ? (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Completed Date
                    </label>
                    <input
                      type="date"
                      value={completedDate}
                      onChange={(e) => setCompletedDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Access</label>
                    <select
                      value={access}
                      onChange={(e) =>
                        setAccess(e.target.value as "myself" | "share" | "share_groups")
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="myself">Myself</option>
                      <option value="share">Shared with All Users</option>
                      <option value="share_groups">Shared with Group</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Note / Description */}
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Note</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
                  placeholder="Optional workout note..."
                  rows={4}
                  maxLength={1000}
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </div>

          {/* Exercise section */}
          <DndContext
            sensors={dndSensors}
            collisionDetection={closestCenter}
            onDragStart={handleDndStart}
            onDragOver={handleDndOver}
            onDragEnd={handleDndEnd}
          >
            <SortableContext
              items={["palette-section", "palette-exercise", ...items.map((i) => i.id)]}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-4">
                {/* Canvas */}
                <div className="w-full">
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-sm font-medium text-slate-700">Exercises</p>
                    <span className="text-xs text-slate-400">
                      {
                        items.filter(
                          (i) =>
                            i.type === "exercise" &&
                            (i as WorkoutExerciseItem).variables,
                        ).length
                      }{" "}
                      exercise(s)
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <CanvasDropZone isPaletteDragging={!!activePaletteType} />
                  ) : (
                    <>
                      <ExerciseList
                        items={items}
                        onItemsChange={setItems}
                        exercisesList={exercisesList}
                        profileId={profileId}
                        measurementSystem={measurementSystem}
                        onSelectExercise={setSelectedExerciseId}
                        isPaletteDragging={!!activePaletteType}
                        overItemId={overItemId}
                      />
                      {activePaletteType && (
                        <EndDropZone active={overItemId === null} />
                      )}
                    </>
                  )}
                </div>

                {/* Palette row */}
                <div className="w-full">
                  <p className="mb-2.5 text-sm font-medium text-slate-700">Elements</p>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    {WORKOUT_FORM_PALETTE_ITEMS.map((p) => (
                      <WorkoutPalettePill
                        key={p.type}
                        {...p}
                        onAdd={
                          p.type === "section" ? handleAddSection : handleAddExercise
                        }
                      />
                    ))}
                  </div>
                  <p className="mt-2.5 text-[10px] font-medium text-slate-400">
                    Drag onto canvas or click&nbsp;+
                  </p>
                  <button
                    onClick={() => setCreateExOpen(true)}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:shadow-sm"
                  >
                    <Dumbbell className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Create Exercise</span>
                  </button>
                </div>
              </div>
            </SortableContext>

            <DragOverlay dropAnimation={null}>
              {activePaletteType ? (
                <WorkoutOverlayPill type={activePaletteType} />
              ) : null}
            </DragOverlay>
          </DndContext>

          {/* Divider */}
          <hr className="border-slate-200" />

          {/* Save actions */}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() =>
                router.push(profileId ? `/profile/${profileId}/program` : "/workouts")
              }
              disabled={saving}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            {mode === "edit" && programId ? (
              <div className="relative" ref={dropdownRef}>
                <div className="flex">
                  <button
                    onClick={() => handleSave(false)}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-l-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Workout
                  </button>
                  <button
                    onClick={() => setSaveDropdownOpen((p) => !p)}
                    disabled={saving}
                    className="flex items-center rounded-r-xl border-l border-blue-500 bg-blue-600 px-2.5 py-2.5 text-white transition-all hover:bg-blue-500 disabled:opacity-50"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
                {saveDropdownOpen && (
                  <div className="absolute right-0 top-full z-10 mt-1 w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                    <button
                      onClick={() => handleSave(false)}
                      className="block w-full px-4 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-blue-50"
                    >
                      Save Workout
                    </button>
                    <button
                      onClick={() => handleSave(true)}
                      className="block w-full px-4 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-blue-50"
                    >
                      Save & Complete Workout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => handleSave(false)}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {mode === "create" ? "Create Workout" : "Save Workout"}
              </button>
            )}
          </div>
        </div>

        {/* Right column — exercise detail panel (desktop) */}
        <div className="hidden lg:block">
          <ExerciseDetailPanel
            exerciseId={selectedExerciseId}
            onClose={() => setSelectedExerciseId(null)}
          />
        </div>
      </div>

      {/* Exercise detail bottom drawer (mobile only) */}
      {isMobile && (
        <Drawer
          open={selectedExerciseId !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedExerciseId(null);
          }}
          direction="bottom"
        >
          <DrawerContent>
            <div className="overflow-y-auto p-4 pb-8">
              <ExerciseDetailPanel
                exerciseId={selectedExerciseId}
                onClose={() => setSelectedExerciseId(null)}
              />
            </div>
          </DrawerContent>
        </Drawer>
      )}

      {/* Create Exercise modal */}
      <ResponsiveModal open={createExOpen} onOpenChange={setCreateExOpen}>
        <ResponsiveModalContent className="p-0 sm:max-w-3xl">
          <ResponsiveModalTitle className="sr-only">
            Create Exercise
          </ResponsiveModalTitle>
          <ExerciseForm
            mode="create"
            isSubmitting={
              createExerciseMutation.isPending || uploadFileMutation.isPending
            }
            onSubmit={handleCreateExerciseSubmit}
            onCancel={() => setCreateExOpen(false)}
          />
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
