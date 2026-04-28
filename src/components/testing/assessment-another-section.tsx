"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssessmentAnotherSectionProps } from "@/types/metrics";

export function AssessmentAnotherSection({
  group,
  formData,
  onChange,
}: AssessmentAnotherSectionProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50">
      <div className="border-b border-slate-100 px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-500">
          {group.group_title}
        </p>
      </div>

      <div
        className={cn(
          "p-4 lg:p-5",
          group.subcategory
            ? "grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            : "space-y-4",
        )}
      >
        {group.groups.map((subGroup, idx) => (
          <div key={idx} className="space-y-3">
            {group.subcategory && (subGroup.group_title || subGroup.subtitle) && (
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  {subGroup.group_title || subGroup.subtitle}
                </p>
                {subGroup.group_title && subGroup.subtitle && (
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {subGroup.subtitle}
                  </p>
                )}
              </div>
            )}

            {subGroup.img && (
              <div className="flex justify-center rounded-xl bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={subGroup.img}
                  alt={subGroup.group_title}
                  className="max-h-48 w-auto max-w-full object-contain"
                />
              </div>
            )}

            <div className="space-y-1">
              {subGroup.fields.map((field) => {
                const value = formData[field.category]?.[field.name] ?? "";

                if (field.type === "checkbox") {
                  const checked = value === "1";
                  return (
                    <label
                      key={field.name}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-white"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() =>
                          onChange(field.category, field.name, checked ? "0" : "1")
                        }
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all",
                          checked
                            ? "border-blue-600 bg-blue-600"
                            : "border-slate-300 bg-white",
                        )}
                      >
                        {checked && (
                          <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                        )}
                      </button>
                      <span className="text-sm leading-snug text-slate-700">
                        {field.label}
                      </span>
                    </label>
                  );
                }

                if (field.type === "radio" && field.values && field.desc) {
                  return (
                    <div key={field.name} className="space-y-1">
                      {field.values.map((val, vi) => {
                        const selected = value === String(val);
                        return (
                          <label
                            key={vi}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-white"
                          >
                            <button
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() =>
                                onChange(field.category, field.name, String(val))
                              }
                              className={cn(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                                selected
                                  ? "border-blue-600 bg-blue-600"
                                  : "border-slate-300 bg-white",
                              )}
                            >
                              {selected && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </button>
                            <span className="text-sm text-slate-700">
                              {field.desc![vi]}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  );
                }

                return null;
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
