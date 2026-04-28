"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useGoalFormFields, useUpdateMetricGoal } from "@/hooks/use-metrics";
import type { GoalFormField, GoalFormModalProps } from "@/types/metrics";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { cn } from "@/lib/utils";
import { tomorrowStr, apiDateToInput, inputDateToApi } from "@/lib/date-utils";
import { hmsToSeconds } from "@/lib/time-utils";

export function GoalFormModal({
  open,
  onOpenChange,
  profileId,
  metric,
  label,
  onSuccess,
}: GoalFormModalProps) {
  const [goalDate, setGoalDate] = useState(tomorrowStr());
  const [fieldData, setFieldData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: fields, isLoading } = useGoalFormFields(profileId, metric, open);
  const mutation = useUpdateMetricGoal(profileId);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFieldData({});

      setErrors({});

      setGoalDate(tomorrowStr());
    }
  }, [open]);

  const handleChange = (key: string, val: string) => {
    setFieldData((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const submit = () => {
    if (!metric || !fields) return;
    const errs: Record<string, string> = {};
    fields.forEach((f: GoalFormField) => {
      if (f.name === "goal_date") return;
      if (!fieldData[f.name]) errs[f.name] = "Field is required";
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const goalValueField = fields.find((f: GoalFormField) => f.name === "goal_value");
    let goalValue: unknown = fieldData["goal_value"] ?? "";
    if (
      goalValueField?.label?.toLowerCase().includes("plank time") ||
      metric === "row_500m"
    ) {
      const hms = String(goalValue);
      if (hms.includes(":")) goalValue = hmsToSeconds(hms);
    }

    mutation.mutate([{ name: metric, goal_value: goalValue, goal_date: goalDate }], {
      onSuccess: () => {
        onOpenChange(false);
        onSuccess();
      },
    });
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-md">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Add Goal — {label}</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Set a goal value and target date.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto px-4 md:px-0 space-y-4">
            {(fields ?? []).map((f: GoalFormField, idx: number) => {
              if (f.name === "goal_date") {
                return (
                  <div key={idx} className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      {f.label}
                    </label>
                    <input
                      type="date"
                      value={apiDateToInput(goalDate)}
                      onChange={(e) => setGoalDate(inputDateToApi(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                );
              }
              const isTime =
                f.label?.toLowerCase().includes("plank time") ||
                (metric === "row_500m" && f.name === "goal_value");
              return (
                <div key={idx} className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">
                    {f.label}
                  </label>
                  <input
                    type="text"
                    placeholder={isTime ? "HH:MM:SS" : ""}
                    value={
                      isTime
                        ? (fieldData[f.name] ?? "00:00:00")
                        : (fieldData[f.name] ?? "")
                    }
                    onChange={(e) => handleChange(f.name, e.target.value)}
                    className={cn(
                      "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition",
                      errors[f.name]
                        ? "border-rose-300 focus:border-rose-500"
                        : "border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                    )}
                  />
                  {errors[f.name] && (
                    <p className="text-xs text-rose-500">{errors[f.name]}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={mutation.isPending || isLoading}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {mutation.isPending ? "Saving..." : "Save Goal"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
