"use client";

import { cn } from "@/lib/utils";
import type { ReferenceExerciseDetail, ReferenceTableProps } from "@/types/programs";
import { ChevronRight } from "lucide-react";

export function ReferenceTable({ item, onExerciseClick }: ReferenceTableProps) {
  const allowExercisePopup = item.title !== "Muscular Imbalance";
  const maxValueCount = Math.max(0, ...item.cols.map((col) => col.values.length));
  // Skip the first column (row labels) when checking for actual data
  const dataCols = item.cols.length > 1 ? item.cols.slice(1) : item.cols;
  const hasAnyData = dataCols.some((col) =>
    col.values.some((v) => v !== null && v !== undefined && v !== ""),
  );
  const isEmpty = maxValueCount === 0 || !hasAnyData;

  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200/80 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-blue-500/5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-br from-slate-50/80 to-white px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
          <h3 className="text-sm font-bold tracking-tight text-slate-800">
            {item.title}
          </h3>
        </div>
        {!isEmpty && (
          <span className="flex h-5 items-center rounded-full bg-slate-100 px-2 tabular-nums text-[11px] font-semibold text-slate-500">
            {maxValueCount}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              {item.cols.map((col, i) => (
                <th
                  key={i}
                  className="whitespace-nowrap px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {isEmpty ? (
              <tr>
                <td colSpan={item.cols.length} className="px-5 py-12 text-center">
                  <p className="text-xs italic text-slate-400">No records yet</p>
                </td>
              </tr>
            ) : (
              Array.from({ length: maxValueCount }, (_, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="group/row transition-colors hover:bg-blue-50/30"
                >
                  {item.cols.map((col, colIdx) => {
                    const value = col.values[rowIdx];
                    const isObject =
                      value &&
                      typeof value === "object" &&
                      "title" in value &&
                      "name" in value;

                    return (
                      <td key={colIdx} className="whitespace-nowrap px-5 py-3">
                        {isObject && allowExercisePopup ? (
                          <button
                            type="button"
                            onClick={() =>
                              onExerciseClick(value as ReferenceExerciseDetail)
                            }
                            className="group/btn -ml-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-blue-600 transition-colors hover:bg-blue-100 hover:text-blue-700"
                          >
                            {(value as ReferenceExerciseDetail).name}
                            <ChevronRight className="-translate-x-2 h-3 w-3 opacity-0 transition-all group-hover/btn:translate-x-0 group-hover/btn:opacity-100" />
                          </button>
                        ) : isObject ? (
                          <span className="text-slate-600">
                            {(value as ReferenceExerciseDetail).name}
                          </span>
                        ) : value === null || value === undefined || value === "" ? (
                          <span className="text-slate-300">—</span>
                        ) : (
                          <span
                            className={cn(
                              colIdx === 0
                                ? "font-semibold text-slate-800"
                                : "text-slate-500",
                            )}
                          >
                            {value}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
