"use client";

import { cn } from "@/lib/utils";
import type { AssessmentInputSectionProps } from "@/types/metrics";
import { TimeInput } from "@/components/testing/time-input";

export function AssessmentInputTableSection({
  group,
  formData,
  errors,
  onChange,
}: AssessmentInputSectionProps) {
  const renderableFields = group.field_list.filter(
    (f) => f.rules && ["integer", "decimal", "time"].includes(f.rules.type),
  );

  if (renderableFields.length === 0) return null;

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
                <th className="px-6 py-4 font-semibold text-slate-700">Field</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {renderableFields.map((field) => {
                const errorKey = `${field.category}.${field.name}`;
                const error = errors[errorKey];
                const value = formData[field.category]?.[field.name] ?? "";
                const isTime = field.rules!.type === "time";
                const isDecimal = field.rules!.type === "decimal";

                return (
                  <tr
                    key={field.name}
                    className="group transition-colors hover:bg-slate-50/50"
                  >
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-900">
                        {field.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="max-w-[200px]">
                        {isTime ? (
                          <TimeInput
                            value={value}
                            onChange={(v) => onChange(field.category, field.name, v)}
                            placeholder="hh:mm:ss"
                            hasError={!!error}
                          />
                        ) : (
                          <input
                            type="number"
                            placeholder={isDecimal ? "0.0" : "0"}
                            value={value}
                            step={isDecimal ? "any" : "1"}
                            onKeyDown={(e) => {
                              const blocked = isDecimal
                                ? ["e", "E", "+", "-"]
                                : ["e", "E", "+", "-", "."];
                              if (blocked.includes(e.key)) e.preventDefault();
                            }}
                            onChange={(e) =>
                              onChange(field.category, field.name, e.target.value)
                            }
                            className={cn(
                              "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-slate-300",
                              error
                                ? "border-rose-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20"
                                : "border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                            )}
                          />
                        )}
                        {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
