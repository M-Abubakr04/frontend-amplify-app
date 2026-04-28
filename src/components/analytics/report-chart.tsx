"use client";

import { getGraphField, getRowLabel } from "@/helpers/analytics";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ReportChartProps } from "@/types/analytics";

export type { ReportChartProps } from "@/types/analytics";

export function ReportChart({ fields, rows }: ReportChartProps) {
  const isMobile = useIsMobile();
  const graphField = getGraphField(fields);

  if (!graphField || rows.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-slate-400">
        No chart data available.
      </div>
    );
  }

  const GRID_LINES = isMobile ? 3 : 5;
  const ROW_H = isMobile ? 36 : 40;
  const LABEL_W = isMobile ? 90 : 180;

  const values = rows.map((r) => {
    const v = r[graphField.key];
    return v != null && v !== "" && v !== "--" ? parseFloat(String(v)) : 0;
  });

  const maxAbs = Math.max(...values.map(Math.abs), 1);
  const isPercent = graphField.type === "percent";

  const formatVal = (n: number) =>
    isPercent ? `${n.toFixed(0)}%` : n % 1 === 0 ? String(n) : n.toFixed(1);

  const ticks = Array.from({ length: GRID_LINES }, (_, i) =>
    Math.round(((i + 1) / GRID_LINES) * maxAbs),
  );

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-6">
      {/* ── X-axis tick labels ── */}
      <div
        className="mb-1 flex text-[10px] text-slate-400 sm:text-[11px]"
        style={{ paddingLeft: LABEL_W }}
      >
        {/* Negative side */}
        <div className="flex flex-1 justify-between">
          {[...ticks].reverse().map((t, i) => (
            <span key={i} className="w-0 -translate-x-1/2 text-center">
              {formatVal(-t)}
            </span>
          ))}
          <span className="w-0 -translate-x-1/2 text-center font-semibold text-slate-500">
            0
          </span>
        </div>
        {/* Positive side */}
        <div className="flex flex-1 justify-between">
          <span className="w-0" />
          {ticks.map((t, i) => (
            <span key={i} className="w-0 -translate-x-1/2 text-center">
              {formatVal(t)}
            </span>
          ))}
        </div>
      </div>

      {/* ── Chart rows ── */}
      <div className="divide-y divide-slate-100 border-t border-slate-100">
        {rows.map((row, i) => {
          const raw = values[i];
          const isPositive = raw >= 0;
          const pct = Math.min(Math.abs(raw) / maxAbs, 1) * 100;
          const label = getRowLabel(row);
          const displayVal = isPercent
            ? `${raw.toFixed(2)}%`
            : Number.isInteger(raw)
              ? String(raw)
              : raw.toFixed(2);

          return (
            <div key={i} className="group flex items-center" style={{ height: ROW_H }}>
              {/* Row label */}
              <div
                className="shrink-0 truncate pr-3 text-right text-xs text-slate-600 group-hover:text-slate-900 sm:pr-4 sm:text-sm"
                style={{ width: LABEL_W }}
                title={label}
              >
                {label}
              </div>

              {/* Bar area */}
              <div className="relative flex flex-1 items-center">
                {/* Grid lines */}
                <div className="pointer-events-none absolute inset-0 flex">
                  <div className="flex flex-1 justify-around">
                    {ticks.map((_, gi) => (
                      <div key={gi} className="h-full w-px bg-slate-100" />
                    ))}
                  </div>
                  <div className="h-full w-px shrink-0 bg-slate-300" />
                  <div className="flex flex-1 justify-around">
                    {ticks.map((_, gi) => (
                      <div key={gi} className="h-full w-px bg-slate-100" />
                    ))}
                  </div>
                </div>

                {/* Negative (left) half */}
                <div className="flex flex-1 items-center justify-end">
                  {!isPositive && pct > 0 && (
                    <div
                      className="relative rounded-l-sm"
                      style={{
                        height: isMobile ? 14 : 20,
                        width: `${pct}%`,
                        backgroundColor: "rgba(255,162,85,0.45)",
                        border: "1.5px solid rgba(255,162,85,0.9)",
                      }}
                    />
                  )}
                </div>

                {/* Center axis */}
                <div
                  className="shrink-0 bg-slate-300"
                  style={{ width: 1, height: isMobile ? 14 : 20 }}
                />

                {/* Positive (right) half */}
                <div className="flex flex-1 items-center justify-start">
                  {isPositive && pct > 0 && (
                    <div
                      className="relative rounded-r-sm"
                      style={{
                        height: isMobile ? 14 : 20,
                        width: `${pct}%`,
                        backgroundColor: "rgba(54,105,255,0.35)",
                        border: "1.5px solid rgba(54,105,255,0.8)",
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Value label */}
              <div className="w-10 shrink-0 pl-2 text-[11px] font-medium text-slate-500 sm:w-16 sm:pl-3 sm:text-xs">
                {displayVal}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
