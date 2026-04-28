"use client";

import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { Printer, Loader2 } from "lucide-react";
import { useProgramDetail } from "@/hooks/use-programs";
import { T, PRINT_STYLES } from "@/lib/print-tokens";

interface Props {
  programId: number | null;
}

export default function ProgramFullPrintPage({ programId }: Props) {
  const { data: programDetail, isLoading } = useProgramDetail(programId);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: programDetail?.title ?? "Program",
    pageStyle: PRINT_STYLES,
  });

  if (isLoading || !programDetail) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">Loading program…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-slate-900 sm:text-lg">
            {programDetail.title}
          </h1>
          <p className="text-xs text-slate-500">
            {programDetail.workouts.length} workout
            {programDetail.workouts.length === 1 ? "" : "s"} · {programDetail.duration}{" "}
            week{programDetail.duration === 1 ? "" : "s"}
          </p>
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

      {/* Preview */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 p-6 shadow-sm">
        <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div ref={printRef}>
            <div style={{ padding: "32px", fontFamily: T.fontFamily }}>
              {/* Header */}
              <div
                className="print-header"
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  borderBottom: `2px solid ${T.color.dark}`,
                  paddingBottom: "16px",
                  marginBottom: "24px",
                }}
              >
                <div>
                  <h1
                    className="print-title"
                    style={{
                      fontSize: "26px",
                      fontWeight: 700,
                      margin: "0 0 4px",
                      color: T.color.dark,
                    }}
                  >
                    {programDetail.title}
                  </h1>
                  <p
                    className="print-duration"
                    style={{ fontSize: "13px", color: T.color.muted, margin: 0 }}
                  >
                    {programDetail.duration} week
                    {programDetail.duration === 1 ? "" : "s"}
                  </p>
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
              {programDetail.description && (
                <div className="print-section" style={{ marginBottom: "24px" }}>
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
                    Description
                  </p>
                  <p
                    className="print-description"
                    style={{
                      fontSize: "13px",
                      color: T.color.mid,
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    {programDetail.description}
                  </p>
                </div>
              )}

              {/* Workout list */}
              <div>
                <p
                  className="print-label"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: T.color.blue,
                    margin: "0 0 12px",
                  }}
                >
                  Workouts
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {programDetail.workouts.map((workout, i) => (
                    <div
                      key={workout.id}
                      className="print-exercise"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "10px 14px",
                        border: `1px solid ${T.color.border}`,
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
                        {i + 1}
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 600,
                          color: T.color.dark,
                        }}
                      >
                        {workout.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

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
          </div>
        </div>
      </div>
    </div>
  );
}
