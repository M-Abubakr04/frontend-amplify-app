"use client";

import { cn } from "@/lib/utils";
import type { AssessmentInputSectionProps } from "@/types/metrics";
import { TimeInput } from "@/components/testing/time-input";

export function AssessmentInputSection({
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
    <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-blue-500">
        {group.group_title}
      </p>

      <div className="space-y-3">
        {renderableFields.map((field) => {
          const errorKey = `${field.category}.${field.name}`;
          const error = errors[errorKey];
          const value = formData[field.category]?.[field.name] ?? "";
          const isTime = field.rules!.type === "time";
          const isDecimal = field.rules!.type === "decimal";

          return (
            <div key={field.name} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                {field.label}
              </label>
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
                  onChange={(e) => onChange(field.category, field.name, e.target.value)}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-slate-300",
                    error
                      ? "border-rose-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20"
                      : "border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                  )}
                />
              )}
              {error && <p className="text-xs text-rose-500">{error}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
