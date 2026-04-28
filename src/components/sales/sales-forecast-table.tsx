"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";

import { SortIndicator } from "@/components/ui/filter-dropdown";
import {
  salesForecastGoalEditTitle,
  salesForecastMetricDisplay,
  salesForecastUserCellLabel,
} from "@/helpers/sales-format";
import {
  type SalesForecastEditableGoalField,
  type SalesForecastItem,
  type SalesForecastRow,
  type SalesForecastTableProps,
  SALES_FORECAST_EDITABLE_GOAL_FIELD_SET,
  SALES_FORECAST_TABLE_COLS,
  salesForecastItemSelectionKey,
} from "@/types/sales";

export type { SalesForecastTableProps } from "@/types/sales";

export function SalesForecastTable({
  rows,
  onEditGoal,
  sortField = "",
  sortDirection = "asc",
  onSort,
  selectedForecastKey = null,
  onForecastItemSelect,
}: SalesForecastTableProps) {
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

  function monthCellLabel(row: SalesForecastRow): string {
    return row.month == null || row.month === "" ? "—" : String(row.month);
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/50">
            {SALES_FORECAST_TABLE_COLS.map((c) => {
              const sortable = Boolean(onSort);
              const sf = c.sortField;
              return (
                <th
                  key={c.key}
                  className={`whitespace-nowrap px-6 py-4 font-semibold text-slate-600 ${
                    sortable
                      ? "cursor-pointer select-none transition-colors hover:bg-slate-100/60"
                      : ""
                  }`}
                  onClick={sortable ? () => onSort?.(sf) : undefined}
                  onKeyDown={
                    sortable
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSort?.(sf);
                          }
                        }
                      : undefined
                  }
                  tabIndex={sortable ? 0 : undefined}
                  role={sortable ? "button" : undefined}
                >
                  <div className="flex items-center gap-2">
                    <span>{c.label}</span>
                    {sortable ? (
                      <SortIndicator
                        field={sf}
                        sort={sortField}
                        sortBy={sortDirection}
                      />
                    ) : null}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const month = String(row.month ?? idx);
            const hasItems = row._forecast_items.length > 0;
            const isExpanded = !!expanded[month];

            return (
              <Fragment key={`${month}-${idx}`}>
                <tr
                  className={`border-b border-slate-50 transition-colors hover:bg-slate-50/50 ${
                    hasItems ? "cursor-pointer" : ""
                  }`}
                  onClick={() => hasItems && toggleMonth(month)}
                >
                  {SALES_FORECAST_TABLE_COLS.map((c, colIdx) => {
                    const v = row[c.key];
                    if (colIdx === 0) {
                      return (
                        <td key={c.key} className="px-6 py-4 text-slate-700">
                          <div className="flex items-center justify-between gap-2">
                            <span>{monthCellLabel(row)}</span>
                            <span className="inline-flex h-5 w-5 items-center justify-center text-blue-600">
                              {hasItems ? (
                                isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )
                              ) : null}
                            </span>
                          </div>
                        </td>
                      );
                    }
                    return (
                      <td key={c.key} className="px-6 py-4 text-slate-700">
                        {salesForecastMetricDisplay(v, "money" in c && c.money)}
                      </td>
                    );
                  })}
                </tr>

                {hasItems && isExpanded
                  ? row._forecast_items.map((item) => {
                      const sel = { month, item };
                      const selKey = salesForecastItemSelectionKey(sel);
                      const isSel = selectedForecastKey === selKey;
                      return (
                        <tr
                          key={`${month}-user-${item.user_id}`}
                          className={`border-b border-slate-50 ${
                            isSel ? "bg-blue-50/50" : "bg-slate-50/30"
                          }`}
                        >
                          {SALES_FORECAST_TABLE_COLS.map((c, colIdx) => {
                            if (colIdx === 0) {
                              return (
                                <td
                                  key={c.key}
                                  className="py-3 pr-6 pl-8 text-slate-700 sm:pl-10"
                                >
                                  <div className="pl-3 sm:pl-4">
                                    {onForecastItemSelect ? (
                                      <button
                                        type="button"
                                        className={`text-left text-sm font-medium underline-offset-2 hover:text-blue-700 hover:underline ${
                                          isSel ? "text-blue-800" : "text-slate-800"
                                        }`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onForecastItemSelect(isSel ? null : sel);
                                        }}
                                      >
                                        {salesForecastUserCellLabel(item)}
                                      </button>
                                    ) : (
                                      <span className="text-sm text-slate-700">
                                        {salesForecastUserCellLabel(item)}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              );
                            }
                            const value = item[c.key as keyof SalesForecastItem];
                            const editable = SALES_FORECAST_EDITABLE_GOAL_FIELD_SET.has(
                              c.key,
                            );
                            return (
                              <td key={c.key} className="px-6 py-3 text-slate-700">
                                <span className="inline-flex items-center gap-2">
                                  {salesForecastMetricDisplay(
                                    value,
                                    "money" in c && c.money,
                                  )}
                                  {editable ? (
                                    <button
                                      type="button"
                                      className="inline-flex h-4 w-4 cursor-pointer items-center justify-center text-slate-400 transition-colors hover:text-blue-600"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onEditGoal?.({
                                          month,
                                          item,
                                          field:
                                            c.key as SalesForecastEditableGoalField,
                                          title: salesForecastGoalEditTitle(c.label),
                                        });
                                      }}
                                      aria-label={salesForecastGoalEditTitle(c.label)}
                                      title={salesForecastGoalEditTitle(c.label)}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
