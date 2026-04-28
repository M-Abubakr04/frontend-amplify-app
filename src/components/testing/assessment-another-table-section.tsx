"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssessmentAnotherSectionProps } from "@/types/metrics";
import { AssessmentImageTooltip } from "@/components/testing/assessment-image-tooltip";

export function AssessmentAnotherTableSection({
  group,
  formData,
  onChange,
}: AssessmentAnotherSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          {group.group_title}
        </h2>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 font-semibold text-slate-700">Assessment</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Selection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.groups.map((subGroup, idx) => (
                <>
                  {/* Sub-group separator row */}
                  {group.subcategory && (subGroup.group_title || subGroup.subtitle) && (
                    <tr key={`sep-${idx}`} className="bg-slate-50/80">
                      <td colSpan={2} className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div>
                            {subGroup.group_title && (
                              <p className="text-xs font-semibold text-slate-700">
                                {subGroup.group_title}
                              </p>
                            )}
                            {subGroup.subtitle && (
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {subGroup.subtitle}
                              </p>
                            )}
                          </div>
                          {subGroup.img && (
                            <AssessmentImageTooltip
                              src={subGroup.img}
                              alt={subGroup.group_title ?? ""}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  )}

                  {/* Field rows */}
                  {subGroup.fields.map((field) => {
                    const value = formData[field.category]?.[field.name] ?? "";

                    if (field.type === "checkbox") {
                      const checked = value === "1";
                      return (
                        <tr
                          key={field.name}
                          className="group transition-colors hover:bg-slate-50/50"
                        >
                          <td className="px-6 py-4 text-slate-700">{field.label}</td>
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              onClick={() =>
                                onChange(
                                  field.category,
                                  field.name,
                                  checked ? "0" : "1",
                                )
                              }
                              className={cn(
                                "flex h-4 w-4 items-center justify-center rounded border-2 transition-all",
                                checked
                                  ? "border-blue-600 bg-blue-600"
                                  : "border-slate-300 bg-white",
                              )}
                            >
                              {checked && (
                                <Check
                                  className="h-2.5 w-2.5 text-white"
                                  strokeWidth={3}
                                />
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    }

                    if (field.type === "radio" && field.values && field.desc) {
                      return (
                        <tr
                          key={field.name}
                          className="group transition-colors hover:bg-slate-50/50"
                        >
                          <td className="px-6 py-4 text-slate-700">{field.label}</td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-4">
                              {field.values.map((val, vi) => {
                                const selected = value === String(val);
                                return (
                                  <label
                                    key={vi}
                                    className="flex cursor-pointer items-center gap-2"
                                  >
                                    <button
                                      type="button"
                                      role="radio"
                                      aria-checked={selected}
                                      onClick={() =>
                                        onChange(
                                          field.category,
                                          field.name,
                                          String(val),
                                        )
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
                          </td>
                        </tr>
                      );
                    }

                    return null;
                  })}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
