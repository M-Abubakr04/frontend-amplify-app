"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTestingDetail, useUpdateGoal } from "@/hooks/use-metrics";
import type { GoalFormField, GoalUpdateModalProps } from "@/types/metrics";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { tomorrowStr, apiDateToInput, inputDateToApi } from "@/lib/date-utils";

export function GoalUpdateModal({
  open,
  onOpenChange,
  profileId,
  metric,
  label,
  editingId,
  onSuccess,
}: GoalUpdateModalProps) {
  const [goalDate, setGoalDate] = useState(tomorrowStr());
  const [fieldData, setFieldData] = useState<Record<string, string>>({});

  const { data: detail, isLoading } = useTestingDetail(
    profileId,
    editingId,
    metric,
    open && editingId != null,
  );
  const updateGoalMutation = useUpdateGoal(profileId);
  const isPending = updateGoalMutation.isPending;

  // testings/show always returns full goal array — use it directly
  const goalFields: GoalFormField[] =
    detail?.goal?.filter((f) => f.name !== "id" && f.name !== "goalDate") ?? [];

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFieldData({});
      setGoalDate(tomorrowStr());
      return;
    }
    // Pre-fill from existing goal values if available
    if (detail?.goal && detail.goal.length > 0) {
      const init: Record<string, string> = {};
      detail.goal.forEach((f) => {
        if (f.name === "id") return;
        if (f.name === "goalDate" && f.value) {
          const d = new Date(String(f.value));
          if (!isNaN(d.getTime())) {
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            const dd = String(d.getDate()).padStart(2, "0");

            setGoalDate(`${mm}/${dd}/${d.getFullYear()}`);
          }
          return;
        }
        init[f.name] = f.value != null ? String(f.value) : "";
      });

      setFieldData(init);
    }
  }, [open, detail]);

  const submit = () => {
    if (editingId == null) return;
    const payload: Record<string, unknown> = { goalDate: goalDate };
    goalFields.forEach((f) => {
      payload[f.name] = fieldData[f.name] ?? "";
    });
    updateGoalMutation.mutate(
      { testingId: editingId, payload },
      {
        onSuccess: () => {
          onOpenChange(false);
          onSuccess();
        },
      },
    );
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Update Goal — {label}</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Update the goal for this entry.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto px-4 md:px-0">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Goal Date</label>
                <input
                  type="date"
                  value={apiDateToInput(goalDate)}
                  onChange={(e) => setGoalDate(inputDateToApi(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              {goalFields.map((f) => (
                <div key={f.name} className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">
                    {f.label}
                  </label>
                  <input
                    type="text"
                    value={fieldData[f.name] ?? ""}
                    onChange={(e) =>
                      setFieldData((prev) => ({ ...prev, [f.name]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              ))}
            </div>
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
            disabled={isPending || isLoading}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
