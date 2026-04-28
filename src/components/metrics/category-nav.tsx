"use client";

import { cn } from "@/lib/utils";
import type { CategoryNavProps } from "@/types/metrics";

export function CategoryNav({
  menu,
  activeCategory,
  activeMetricIdx,
  onSelect,
}: CategoryNavProps) {
  const activeItemIdx = menu.findIndex((m) => m.category === activeCategory);
  const activeItem = menu[activeItemIdx];
  const subItems = activeItem?.childs ?? [];

  const selectCategory = (item: (typeof menu)[number]) => {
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
      {/* Category row — ghost text buttons, active gets a solid blue chip */}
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

      {/* Sub-item row — iOS-style segmented control */}
      {subItems.length > 0 && (
        <div
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 w-fit max-w-full"
          style={{ scrollbarWidth: "none" }}
        >
          {subItems.map((child, ci) => {
            const isActive =
              activeMetricIdx[0] === activeItemIdx && activeMetricIdx[1] === ci;
            return (
              <button
                key={ci}
                type="button"
                onClick={() => selectSub(ci)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-all",
                  isActive
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700",
                )}
              >
                {child.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
