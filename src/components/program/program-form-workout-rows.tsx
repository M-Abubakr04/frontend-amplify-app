"use client";

import type { HTMLAttributes } from "react";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Check,
  GripVertical,
  Search,
  Trash2,
  ChevronDown as DropdownIcon,
} from "lucide-react";
import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";
import type { WorkoutRowProps } from "@/types/programs";

export function ProgramFormSortableWorkoutRow({
  dndId,
  children,
}: {
  dndId: string;
  children: (listeners: HTMLAttributes<HTMLElement>) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: dndId });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? transition : undefined,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      {children(listeners ?? {})}
    </div>
  );
}

export function ProgramFormWorkoutRow({
  index,
  workoutId,
  title,
  allWorkouts,
  selectedIds,
  onSelect,
  onRemove,
  dragListeners,
}: WorkoutRowProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const available = allWorkouts.filter((w) => {
    const isCurrentSelection = w.id === workoutId;
    const isOtherRowSelected = selectedIds.includes(w.id) && !isCurrentSelection;
    if (isOtherRowSelected) return false;
    if (search) return w.title.toLowerCase().includes(search.toLowerCase());
    return true;
  });

  return (
    <div className="flex items-center gap-2">
      <div
        {...dragListeners}
        className="flex h-9 w-6 shrink-0 cursor-grab items-center justify-center touch-none text-slate-300 active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="flex-1">
        <Popover
          open={open}
          onOpenChange={(v) => {
            setOpen(v);
            if (!v) setSearch("");
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm transition ${
                open
                  ? "border-blue-500 ring-2 ring-blue-500/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className={title ? "font-medium text-slate-800" : "text-slate-400"}>
                {title || "Select Workout"}
              </span>
              <DropdownIcon
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="overflow-hidden p-0"
            style={{ width: "var(--radix-popover-trigger-width)" }}
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search workouts..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
            <div
              className="max-h-60 overflow-y-auto p-1"
              onWheel={(e) => e.stopPropagation()}
            >
              {available.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-400">
                  {search ? "No workouts found" : "No workouts available"}
                </p>
              ) : (
                available.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onSelect(index, w.id, w.title);
                      setOpen(false);
                      setSearch("");
                    }}
                    className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition ${
                      w.id === workoutId
                        ? "bg-blue-50 text-blue-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {w.id === workoutId && (
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    )}
                    <span className="truncate font-medium">{w.title}</span>
                  </button>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <button
        type="button"
        onClick={() => onRemove(index)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
        title="Remove workout"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
