"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";

import {
  salesForecastGoalEditTitle,
  salesForecastMetricDisplay,
  salesForecastUserCellLabel,
} from "@/helpers/sales-format";
import {
  type SalesForecastEditableGoalField,
  type SalesForecastGridProps,
  type SalesForecastItem,
  SALES_FORECAST_EDITABLE_GOAL_FIELD_SET,
  SALES_FORECAST_GRID_COLS,
  salesForecastItemSelectionKey,
} from "@/types/sales";

export type { SalesForecastGridProps } from "@/types/sales";

export function SalesForecastGrid({
  rows,
  onEditGoal,
  selectedForecastKey = null,
  onForecastItemSelect,
}: SalesForecastGridProps) {
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

  const expandedByDefault = useMemo(
    () =>
      rows.reduce<Record<string, boolean>>((acc, row) => {
        if (row.month && !(row.month in expandedMonths)) acc[row.month] = false;
        return acc;
      }, {}),
    [rows, expandedMonths],
  );

  const expanded = { ...expandedByDefault, ...expandedMonths };

  function toggleMonth(month: string) {
    setExpandedMonths((prev) => ({ ...prev, [month]: !prev[month] }));
  }

  return (
    <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row, idx) => {
        const month = String(row.month ?? idx);
        const hasItems = row._forecast_items.length > 0;
        const isExpanded = !!expanded[month];
        const monthTitle =
          row.month == null || row.month === "" ? "—" : String(row.month);

        return (
          <div
            key={`${month}-${idx}`}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
          >
            {hasItems ? (
              <button
                type="button"
                onClick={() => toggleMonth(month)}
                className="flex w-full items-center justify-between gap-2 border-b border-slate-100 pb-3 text-left transition-colors hover:text-blue-700"
              >
                <span className="text-base font-bold text-slate-900">{monthTitle}</span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-blue-600">
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" aria-hidden />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden />
                  )}
                </span>
              </button>
            ) : (
              <h3 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900">
                {monthTitle}
              </h3>
            )}

            <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
              {SALES_FORECAST_GRID_COLS.map((c) => {
                const v = row[c.key];
                const text = salesForecastMetricDisplay(v, "money" in c && c.money);
                return (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[10px] font-semibold tracking-wide text-slate-500">
                      {c.label}
                    </dt>
                    <dd className="mt-0.5 truncate font-medium text-slate-800">
                      {text}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {hasItems && isExpanded ? (
              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <p className="text-[10px] font-semibold tracking-wide text-slate-500">
                  By User
                </p>
                {row._forecast_items.map((item) => {
                  const sel = { month, item };
                  const selKey = salesForecastItemSelectionKey(sel);
                  const isSel = selectedForecastKey === selKey;
                  return (
                    <div
                      key={`${month}-user-${item.user_id}`}
                      className={`rounded-lg border py-3 pr-3 shadow-sm ${
                        isSel
                          ? "border-blue-200 bg-blue-50/60"
                          : "border-slate-100 bg-slate-50/50"
                      }`}
                    >
                      <div className="pl-3 sm:pl-4">
                        {onForecastItemSelect ? (
                          <button
                            type="button"
                            className={`w-full border-b border-slate-100/90 pb-2 text-left text-sm font-semibold underline-offset-2 hover:text-blue-700 hover:underline ${
                              isSel ? "text-blue-900" : "text-slate-900"
                            }`}
                            onClick={() => onForecastItemSelect(isSel ? null : sel)}
                          >
                            {salesForecastUserCellLabel(item)}
                          </button>
                        ) : (
                          <p className="border-b border-slate-100/90 pb-2 text-sm font-semibold text-slate-900">
                            {salesForecastUserCellLabel(item)}
                          </p>
                        )}
                        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
                          {SALES_FORECAST_GRID_COLS.map((c) => {
                            const value = item[c.key as keyof SalesForecastItem];
                            const editable = SALES_FORECAST_EDITABLE_GOAL_FIELD_SET.has(
                              c.key,
                            );
                            const text = salesForecastMetricDisplay(
                              value,
                              "money" in c && c.money,
                            );
                            return (
                              <div key={c.key} className="min-w-0">
                                <dt className="text-[10px] font-semibold tracking-wide text-slate-500">
                                  {c.label}
                                </dt>
                                <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                                  <span className="min-w-0 truncate">{text}</span>
                                  {editable && onEditGoal ? (
                                    <button
                                      type="button"
                                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white hover:text-blue-600"
                                      onClick={() =>
                                        onEditGoal({
                                          month,
                                          item,
                                          field:
                                            c.key as SalesForecastEditableGoalField,
                                          title: salesForecastGoalEditTitle(c.label),
                                        })
                                      }
                                      aria-label={salesForecastGoalEditTitle(c.label)}
                                      title={salesForecastGoalEditTitle(c.label)}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                </dd>
                              </div>
                            );
                          })}
                        </dl>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
