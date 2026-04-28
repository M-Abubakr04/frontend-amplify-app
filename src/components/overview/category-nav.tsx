"use client";

import type { ActiveMetricItem, CategoryNavProps } from "@/types/metrics";
import { cn } from "@/lib/utils";

export function CategoryNav({
  menu,
  activeCategory,
  activeMetricIdx,
  onSelect,
}: CategoryNavProps) {
  const activeItemIdx = menu.findIndex((m) => m.category === activeCategory);
  const activeItem = menu[activeItemIdx];
  const subItems = activeItem?.childs ?? [];

  const activeSubIdx =
    activeMetricIdx[0] === activeItemIdx && activeMetricIdx[1] >= 0
      ? activeMetricIdx[1]
      : 0;

  const selectCategory = (item: ActiveMetricItem) => {
    const hasChildren = item.childs && item.childs.length > 0;
    const metric = hasChildren
      ? item.childs![0].metric || item.childs![0].childs?.[0]?.metric || item.metric
      : item.metric;
    onSelect(item, hasChildren ? 0 : -1, item.category, metric);
  };

  const selectSub = (ci: number) => {
    if (!activeItem) return;
    const child = activeItem.childs![ci];
    const metric = child.metric || child.childs?.[0]?.metric || activeItem.metric;
    onSelect(activeItem, ci, activeItem.category, metric);
  };

  return (
    <div className="space-y-3">
      {/* Category tabs */}
      <div className="flex gap-0.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {menu.map((item, i) => {
          const isActive = item.category === activeCategory;
          return (
            <button
              key={i}
              type="button"
              onClick={() => selectCategory(item)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-all",
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Sub-items dropdown */}
      {subItems.length > 0 && (
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <label className="text-sm font-medium text-slate-700 shrink-0">
            Calculation:
          </label>
          <select
            value={activeSubIdx}
            onChange={(e) => selectSub(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          >
            {subItems.map((child, ci) => (
              <option key={ci} value={ci}>
                {child.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
