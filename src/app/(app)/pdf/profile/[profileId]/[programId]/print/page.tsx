"use client";

import { useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Loader2 } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { useFetchProgramWorkout } from "@/hooks/use-workouts";
import type { WorkoutApiExercise, WorkoutApiSection } from "@/types/workouts";
import { PRINT_STYLES, T } from "@/lib/print-tokens";

export default function ProgramPrintPage() {
  const params = useParams();
  const router = useRouter();
  const profileId = params?.profileId ? Number(params.profileId) : null;
  const programId = params?.programId ? Number(params.programId) : null;

  const { data, isLoading } = useFetchProgramWorkout(profileId, programId);
  const workout = data?.data;

  const allExercises: WorkoutApiExercise[] = workout?.exercises ?? [];
  const allSections: WorkoutApiSection[] = workout?.sections ?? [];

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: workout?.title ?? "Workout",
    pageStyle: PRINT_STYLES,
  });

  if (isLoading || !workout) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">Loading workout…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              Print Preview
            </h1>
            <p className="text-xs text-slate-500">
              Review the layout before printing or saving as PDF.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => handlePrint()}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 hover:-translate-y-0.5"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      {/* Preview card — mirrors the printed output */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 p-6 shadow-sm">
        <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div ref={printRef}>
            <PrintContent
              workout={workout}
              allExercises={allExercises}
              allSections={allSections}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── PrintContent — uses className that matches PRINT_STYLES classes ───────────
// Inline styles handle the screen preview; the classNames are targeted by
// PRINT_STYLES when react-to-print renders the iframe.

function PrintContent({
  workout,
  allExercises,
  allSections,
}: {
  workout: NonNullable<ReturnType<typeof useFetchProgramWorkout>["data"]>["data"];
  allExercises: WorkoutApiExercise[];
  allSections: WorkoutApiSection[];
}) {
  return (
    <div style={{ padding: "32px", fontFamily: T.fontFamily, color: T.color.dark }}>
      {/* Header */}
      <div
        className="print-header"
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          borderBottom: `1.5px solid ${T.color.dark}`,
          paddingBottom: "20px",
        }}
      >
        <div>
          <h1
            className="print-title"
            style={{
              fontSize: "28px",
              fontWeight: 700,
              margin: "0 0 4px",
              color: T.color.dark,
            }}
          >
            {workout.title}
          </h1>
          {workout.time && (
            <p
              className="print-duration"
              style={{ fontSize: "13px", color: T.color.muted, margin: 0 }}
            >
              {workout.time} min
            </p>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Logo"
          className="print-logo"
          style={{ height: "24px", width: "auto", objectFit: "contain" }}
        />
      </div>

      {/* Description */}
      {workout.description && (
        <div className="print-section" style={{ marginTop: "20px" }}>
          <p
            className="print-label"
            style={{
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: T.color.blue,
              margin: "0 0 6px",
            }}
          >
            Note
          </p>
          <p
            className="print-description"
            style={{ fontSize: "13px", color: T.color.mid, lineHeight: 1.5, margin: 0 }}
          >
            {workout.description}
          </p>
        </div>
      )}

      {/* Exercises without sections */}
      {allExercises.length > 0 && (
        <div className="print-exercises" style={{ marginTop: "24px" }}>
          <p
            className="print-label"
            style={{
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: T.color.blue,
              margin: "0 0 10px",
            }}
          >
            Exercises
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {allExercises.map((ex, i) => (
              <ExerciseBlock key={ex.id} exercise={ex} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Sections */}
      {allSections.length > 0 && (
        <div
          className="print-sections"
          style={{
            marginTop: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          {allSections.map((section) => (
            <div key={section.id} className="print-section-group">
              <p
                className="print-section-label"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: T.color.blue,
                  borderBottom: `1px solid ${T.color.border}`,
                  paddingBottom: "4px",
                  marginBottom: "10px",
                }}
              >
                {section.title}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {section.exercises.map((ex, i) => (
                  <ExerciseBlock key={ex.id} exercise={ex} index={i} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div
        className="print-footer"
        style={{
          marginTop: "48px",
          borderTop: `1px solid ${T.color.border}`,
          paddingTop: "12px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "11px",
          color: T.color.faint,
        }}
      >
        <span>
          PREPARED ON:{" "}
          {new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </span>
        <span>CONFIDENTIAL</span>
      </div>
    </div>
  );
}

function ExerciseBlock({
  exercise,
  index,
}: {
  exercise: WorkoutApiExercise;
  index: number;
}) {
  const hasReps = exercise.variables.includes("reps");
  const hasWeight = exercise.variables.includes("weight");
  const hasDistance = exercise.variables.includes("distance");
  const hasTime = exercise.variables.includes("time");

  return (
    <div
      className="print-exercise"
      style={{
        border: `1px solid ${T.color.border}`,
        borderRadius: "8px",
        padding: "12px 14px",
      }}
    >
      {/* Exercise header */}
      <div
        className="print-exercise-header"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "8px",
        }}
      >
        <span
          className="print-badge"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "20px",
            height: "20px",
            borderRadius: "50%",
            background: T.color.light,
            color: T.color.mid,
            fontSize: "10px",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {index + 1}
        </span>
        <h3
          className="print-exercise-title"
          style={{ fontSize: "14px", fontWeight: 600, color: T.color.dark, margin: 0 }}
        >
          {exercise.title}
        </h3>
      </div>

      {/* Sets table */}
      {exercise.sets.length > 0 && (
        <div className="print-table-wrap" style={{ paddingLeft: "30px" }}>
          <table
            style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}
          >
            <thead>
              <tr style={{ borderBottom: `1px solid ${T.color.border}` }}>
                <th style={{ ...thStyle }}>Set</th>
                {hasReps && <th style={{ ...thStyle }}>Reps</th>}
                {hasWeight && <th style={{ ...thStyle }}>Weight</th>}
                {hasDistance && <th style={{ ...thStyle }}>Distance</th>}
                {hasTime && <th style={{ ...thStyle }}>Time</th>}
              </tr>
            </thead>
            <tbody>
              {exercise.sets.map((set, si) => (
                <tr key={si} style={{ borderBottom: `1px solid #f8fafc` }}>
                  <td style={{ ...tdStyle, fontWeight: 600, color: "#1e293b" }}>
                    {si + 1}
                  </td>
                  {hasReps && <td style={{ ...tdStyle }}>{set.reps || "—"}</td>}
                  {hasWeight && (
                    <td style={{ ...tdStyle }}>
                      {set.weight ? `${set.weight} ${set.weight_unit}` : "—"}
                    </td>
                  )}
                  {hasDistance && (
                    <td style={{ ...tdStyle }}>
                      {set.distance ? `${set.distance} ${set.distance_unit}` : "—"}
                    </td>
                  )}
                  {hasTime && <td style={{ ...tdStyle }}>{set.time || "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  fontSize: "10px",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: T.color.faint,
  padding: "0 0 6px",
  textAlign: "left",
};

const tdStyle: React.CSSProperties = {
  padding: "5px 0",
  color: T.color.mid,
};
