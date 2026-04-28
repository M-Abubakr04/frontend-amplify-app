import { InputStatus, type InputType } from "@/types/form";
import type { FormBuilderProps } from "@/types/form-builder";
import {
  FORM_BUILDER_FIELD_INPUT_CLASS,
  FORM_BUILDER_FIELD_SELECT_CLASS,
  FORM_BUILDER_INPUT_TYPE_OPTIONS,
  FORM_BUILDER_PALETTE_ITEMS,
} from "@/types/form-builder";

export type { FormBuilderProps } from "@/types/form-builder";
import { Trash2, GripVertical, Plus, PlusCircle } from "lucide-react";
import { FC, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  DragOverlay,
  useDroppable,
  TouchSensor,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// ── Draggable palette pill ─────────────────────────────────────────────────────
const PalettePill: FC<{
  type: InputType;
  label: string;
  Icon: FC<{ className?: string }>;
  color: string;
  bg: string;
  onClick: () => void;
}> = ({ type, label, Icon, color, bg, onClick }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: `palette-${type}`,
    data: { isPalette: true, paletteType: type },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      style={{ opacity: isDragging ? 0.35 : 1 }}
      className="grid grid-cols-1 items-center gap-1 group select-none touch-none"
    >
      {/* drag grip area */}
      <div
        {...listeners}
        style={{
          backgroundColor: bg,
          borderColor: color + "44",
          color,
          cursor: "grab",
        }}
        className="w-full inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium select-none transition hover:shadow-sm active:cursor-grabbing"
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
        {/* click-to-add plus button */}
        <button
          type="button"
          onClick={onClick}
          title={`Add ${label}`}
          style={{ color, borderColor: color + "33" }}
          className="ml-auto h-3.5 w-3.5 cursor-pointer group-hover:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

// ── Floating drag overlay ─────────────────────────────────────────────────────
const OverlayPill: FC<{ type: InputType }> = ({ type }) => {
  const meta = FORM_BUILDER_PALETTE_ITEMS.find((p) => p.type === type);
  if (!meta) return null;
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
};

// ── Sortable field card ────────────────────────────────────────────────────────
const SortableItem: FC<{
  item: InputStatus;
  index: number;
  children: React.ReactNode;
  isPaletteDragging: boolean;
  onDelete: () => void;
}> = ({ item, index: _index, children, isPaletteDragging, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.sort, data: { isField: true } });

  const style = isPaletteDragging
    ? {}
    : {
        transform: CSS.Translate.toString(transform),
        transition: isDragging ? transition : undefined,
      };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        opacity: isDragging && !isPaletteDragging ? 0.45 : 1,
        paddingTop: "13px",
        paddingBottom: "20px",
        boxShadow:
          isDragging && !isPaletteDragging
            ? "0 18px 40px rgba(2,6,24,0.14)"
            : "7px 18px 34px 0 rgba(0, 0, 0, 0.04)",
      }}
      className="group px-1 bg-white relative mb-3 flex items-center rounded-lg"
      {...attributes}
    >
      {/* LEFT — Grip */}
      <div
        {...listeners}
        style={{ marginTop: "6px" }}
        className="w-8 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="h-4 w-4 text-slate-400" />
      </div>

      {/* CARD BODY */}
      <div className="flex-1 px-2">{children}</div>

      {/* RIGHT — Delete */}
      <div
        style={{ marginTop: "6px" }}
        className="w-8 flex items-center justify-center"
      >
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

// ── End-of-list drop zone ─────────────────────────────────────────────────────
const EndDropZone: FC<{ active: boolean }> = ({ active }) => {
  const { setNodeRef, isOver } = useDroppable({ id: "end-drop-zone" });
  const showLine = active || isOver;
  return (
    <div ref={setNodeRef} className="h-6 flex items-center">
      <div
        className="relative w-full transition-all duration-150"
        style={{ opacity: showLine ? 1 : 0 }}
      >
        <div className="h-0.5 w-full rounded-full bg-blue-400" />
        <div className="absolute -left-1 -top-1.5 w-3 h-3 rounded-full bg-blue-400" />
      </div>
    </div>
  );
};

// ── Main component ─────────────────────────────────────────────────────────────
export const FormBuilder: FC<FormBuilderProps> = ({ inputStatus, setInputStatus }) => {
  const [activePaletteType, setActivePaletteType] = useState<InputType | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const addItem = (type: InputType) => {
    const newItem: InputStatus = {
      type,
      sort: inputStatus?.length ?? 0,
      label: type === "signature" ? "Signature" : "",
      ...(type === "number" ? { from: 0, to: 200 } : {}),
    };
    setInputStatus([...(inputStatus ?? []), newItem]);
  };

  const updateItem = (index: number, updates: Partial<InputStatus>) => {
    const newInputs = [...(inputStatus ?? [])];
    let updatedItem = { ...newInputs[index], ...updates };
    if (updates.type && updates.type !== "number") {
      delete updatedItem.from;
      delete updatedItem.to;
    }
    if (updates.type === "number") updatedItem = { from: 0, to: 200, ...updatedItem };
    newInputs[index] = updatedItem;
    setInputStatus(newInputs);
  };

  const removeItem = (index: number) => {
    setInputStatus((inputStatus ?? []).filter((_, i) => i !== index));
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6, // prevents accidental drag on click
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150, // long press before drag starts
        tolerance: 5, // slight finger movement allowed
      },
    }),
  );

  const { setNodeRef: setCanvasRef, isOver: isOverCanvas } = useDroppable({
    id: "form-canvas",
  });

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.isPalette) setActivePaletteType(data.paletteType);
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (!activePaletteType) return;
    const { over } = event;
    if (!over) {
      setOverIndex(null);
      return;
    }
    if (over.id === "end-drop-zone" || over.id === "form-canvas") {
      setOverIndex(null);
      return;
    }
    const idx = (inputStatus ?? []).findIndex((i) => i.sort === over.id);
    setOverIndex(idx >= 0 ? idx : null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActivePaletteType(null);
    setOverIndex(null);
    const activeData = active.data.current;

    // Dropped from palette onto canvas or a field card
    if (activeData?.isPalette) {
      if (!over) return;
      const type = activeData.paletteType as InputType;
      const newItem: InputStatus = {
        type,
        sort: 0,
        label: type === "signature" ? "Signature" : "",
        ...(type === "number" ? { from: 0, to: 200 } : {}),
      };
      const existing = [...(inputStatus ?? [])];
      const hoveredIdx =
        over.id === "end-drop-zone" || over.id === "form-canvas"
          ? -1
          : existing.findIndex((i) => i.sort === over.id);
      const insertAt = hoveredIdx >= 0 ? hoveredIdx : existing.length;
      existing.splice(insertAt, 0, newItem);
      setInputStatus(existing.map((item, i) => ({ ...item, sort: i })));
      return;
    }

    // Reordering existing fields
    if (!over || active.id === over.id) return;
    const oldIndex = (inputStatus ?? []).findIndex((i) => i.sort === active.id);
    const newIndex = (inputStatus ?? []).findIndex((i) => i.sort === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const newArray = arrayMove(inputStatus ?? [], oldIndex, newIndex).map(
      (item, i) => ({ ...item, sort: i }),
    );
    setInputStatus(newArray);
  };

  const isEmpty = !inputStatus || inputStatus.length === 0;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={[
          ...FORM_BUILDER_PALETTE_ITEMS.map((p) => `palette-${p.type}`),
          ...(inputStatus ?? []).map((i) => i.sort),
        ]}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex gap-4 flex-col lg:flex-row lg:items-start">
          {/* ── LEFT: Element palette sidebar ── */}
          <div className="lg:w-40 w-full shrink-0 lg:sticky lg:top-6">
            <p className="text-sm font-medium text-slate-700 mb-2.5">Elements</p>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              {FORM_BUILDER_PALETTE_ITEMS.map((p) => (
                <PalettePill key={p.type} {...p} onClick={() => addItem(p.type)} />
              ))}
            </div>
            <p className="mt-3 text-[10px] text-slate-700 font-medium">
              Drag onto canvas or click&nbsp;+
            </p>
          </div>

          {/* ── Divider ── */}
          <div className="w-px self-stretch bg-slate-100" />

          {/* ── RIGHT: Form canvas ── */}
          <div className="flex-1 min-w-0">
            <p className="text0sm text-slate-700 font-medium mb-2.5">Form Fields</p>

            {/* Drop zone */}
            <div
              ref={setCanvasRef}
              style={{
                minHeight: isEmpty ? 200 : undefined,
                borderColor:
                  activePaletteType && isOverCanvas
                    ? "#60a5fa"
                    : isEmpty
                      ? "#e2e8f0"
                      : "transparent",
                backgroundColor:
                  activePaletteType && isOverCanvas
                    ? "#eff6ff"
                    : isEmpty
                      ? "#f8fafc"
                      : "transparent",
                transition: "border-color 0.15s, background-color 0.15s",
              }}
              className={`rounded-xl ${isEmpty ? "border-2 border-dashed" : ""}`}
            >
              {/* Empty state */}
              {isEmpty && (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center pointer-events-none">
                  {activePaletteType && isOverCanvas ? (
                    <>
                      <PlusCircle className="h-8 w-8 mb-1 text-blue-400" />
                      <p className="text-sm font-semibold text-blue-500">Drop to add</p>
                    </>
                  ) : (
                    <>
                      <Plus className="h-8 w-8 mb-2 text-slate-300" />
                      <p className="text-sm font-medium text-slate-400">
                        Canvas is empty
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Drag elements from the left
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Field cards */}
              {!isEmpty && (
                <>
                  {(inputStatus ?? []).map((item, index) => (
                    <div key={item.sort ?? index}>
                      {/* Insertion indicator: show BEFORE this card when palette item hovers over it */}
                      {activePaletteType && overIndex === index && (
                        <div className="mb-1 h-0.5 rounded-full bg-blue-400 relative pointer-events-none">
                          <div className="absolute -left-1 -top-1.5 w-3 h-3 rounded-full bg-blue-400" />
                        </div>
                      )}
                      <SortableItem
                        item={item}
                        index={index}
                        isPaletteDragging={!!activePaletteType}
                        onDelete={() => removeItem(index)}
                      >
                        <div className="">
                          {/* SECTION */}
                          {item.type === "section" && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">
                                Section
                              </label>
                              <div className="flex gap-2 items-center">
                                <input
                                  type="text"
                                  value={item.label || ""}
                                  onChange={(e) =>
                                    updateItem(index, { label: e.target.value })
                                  }
                                  placeholder="Section title…"
                                  className={
                                    FORM_BUILDER_FIELD_INPUT_CLASS + " font-semibold"
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {/* QUESTION */}
                          {(item.type === "question" ||
                            FORM_BUILDER_INPUT_TYPE_OPTIONS.some(
                              (o) => o.type === item.type,
                            )) && (
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-slate-700">
                                Question
                              </label>
                              <div className="flex gap-2">
                                <div className="grid flex-1 grid-cols-1 gap-2 md:grid-cols-2">
                                  <input
                                    type="text"
                                    value={item.label || ""}
                                    onChange={(e) =>
                                      updateItem(index, { label: e.target.value })
                                    }
                                    placeholder="Question text…"
                                    className={FORM_BUILDER_FIELD_INPUT_CLASS}
                                  />
                                  <select
                                    value={item.type}
                                    onChange={(e) =>
                                      updateItem(index, {
                                        type: e.target.value as InputType,
                                      })
                                    }
                                    className={FORM_BUILDER_FIELD_SELECT_CLASS}
                                  >
                                    <option value="question">Select type…</option>
                                    {FORM_BUILDER_INPUT_TYPE_OPTIONS.map((opt) => (
                                      <option key={opt.id} value={opt.type}>
                                        {opt.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              {["radio", "checkbox"].includes(item.type) && (
                                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-2">
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    Options
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {(item.options ?? []).map((opt, optIndex) => (
                                      <div
                                        key={optIndex}
                                        className="flex gap-2 items-center"
                                      >
                                        <span className="text-slate-300 text-sm">
                                          {item.type === "radio" ? "○" : "□"}
                                        </span>
                                        <input
                                          type="text"
                                          value={opt.label}
                                          onChange={(e) => {
                                            const newOptions = [
                                              ...(item.options ?? []),
                                            ];
                                            newOptions[optIndex] = {
                                              ...newOptions[optIndex],
                                              label: e.target.value,
                                            };
                                            updateItem(index, { options: newOptions });
                                          }}
                                          placeholder={`Option ${optIndex + 1}`}
                                          className={FORM_BUILDER_FIELD_INPUT_CLASS}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const newOptions = [
                                              ...(item.options ?? []),
                                            ];
                                            newOptions.splice(optIndex, 1);
                                            updateItem(index, { options: newOptions });
                                          }}
                                          className="shrink-0 p-1 rounded text-slate-300 hover:text-red-500 transition"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItem(index, {
                                        options: [
                                          ...(item.options ?? []),
                                          { label: "" },
                                        ],
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-500 hover:border-blue-400 hover:text-blue-600 transition"
                                  >
                                    + Add option
                                  </button>
                                </div>
                              )}

                              {item.type === "number" && (
                                <div className="flex gap-3 items-end rounded-lg border border-slate-100 bg-slate-50 p-3">
                                  <div className="flex flex-1 flex-col gap-1">
                                    <label className="text-xs font-medium text-slate-500">
                                      Min
                                    </label>
                                    <input
                                      type="number"
                                      value={item.from ?? 0}
                                      onChange={(e) =>
                                        updateItem(index, {
                                          from: Math.min(
                                            200,
                                            Math.max(0, parseInt(e.target.value)),
                                          ),
                                        })
                                      }
                                      min={0}
                                      max={200}
                                      className={FORM_BUILDER_FIELD_INPUT_CLASS}
                                    />
                                  </div>
                                  <div className="pb-2 text-slate-300 text-lg">→</div>
                                  <div className="flex flex-1 flex-col gap-1">
                                    <label className="text-xs font-medium text-slate-500">
                                      Max
                                    </label>
                                    <input
                                      type="number"
                                      value={item.to ?? 200}
                                      onChange={(e) =>
                                        updateItem(index, {
                                          to: Math.min(
                                            200,
                                            Math.max(0, parseInt(e.target.value)),
                                          ),
                                        })
                                      }
                                      min={0}
                                      max={200}
                                      className={FORM_BUILDER_FIELD_INPUT_CLASS}
                                    />
                                  </div>
                                  {item.from !== undefined &&
                                    item.to !== undefined &&
                                    item.from > item.to && (
                                      <p className="pb-2 text-xs text-red-500">
                                        Min &gt; Max
                                      </p>
                                    )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* PARAGRAPH */}
                          {item.type === "paragraph" && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">
                                Paragraph
                              </label>
                              <div className="flex gap-2">
                                <textarea
                                  value={item.label}
                                  onChange={(e) =>
                                    updateItem(index, { label: e.target.value })
                                  }
                                  placeholder="Enter paragraph text…"
                                  className={
                                    FORM_BUILDER_FIELD_INPUT_CLASS + " h-20 resize-none"
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {/* SIGNATURE */}
                          {item.type === "signature" && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">
                                Signature
                              </label>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 rounded-lg border-2 border-dashed border-[#fff1ea] bg-[#fff1ea] px-4 py-3 text-sm font-medium text-[#F27232]">
                                  Add Signature here
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </SortableItem>
                    </div>
                  ))}

                  {/* End-of-list drop target — always present during palette drag */}
                  {activePaletteType && <EndDropZone active={overIndex === null} />}
                </>
              )}
            </div>
          </div>
        </div>
      </SortableContext>

      {/* Floating drag overlay */}
      <DragOverlay dropAnimation={null}>
        {activePaletteType ? <OverlayPill type={activePaletteType} /> : null}
      </DragOverlay>
    </DndContext>
  );
};
