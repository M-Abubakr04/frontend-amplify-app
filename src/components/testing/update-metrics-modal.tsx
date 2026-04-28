"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalFooter,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal";
import {
  useProfileMetrics,
  useUpdateProfileMetrics,
  useUpdateAssessmentTitle,
} from "@/hooks/use-testing";
import type { UpdateMetricsModalProps } from "@/types/metrics";

export function UpdateMetricsModal({
  open,
  onOpenChange,
  profileId,
  assessment,
  assessmentTitle,
}: UpdateMetricsModalProps) {
  const [label, setLabel] = useState(assessmentTitle);
  const [metricValues, setMetricValues] = useState<Record<number, string>>({});
  const [initialValues, setInitialValues] = useState<Record<number, string>>({});

  const { data: metrics, isLoading } = useProfileMetrics(open ? profileId : null);
  const updateMetricsMutation = useUpdateProfileMetrics(profileId);
  const updateTitleMutation = useUpdateAssessmentTitle(profileId);

  // Sync label when modal opens or title changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setLabel(assessmentTitle);
  }, [open, assessmentTitle]);

  // Seed metric toggle state when data loads
  useEffect(() => {
    if (!metrics || !assessment) return;
    const init: Record<number, string> = {};
    for (const m of metrics) {
      const match = m.assessment.find((a) => a.assessment === assessment);
      // Coerce to string — API may return numeric 1/0 instead of "1"/"0"
      init[m.metric_id] = match != null ? String(match.value) : "0";
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMetricValues(init);

    setInitialValues(init);
  }, [metrics, assessment]);

  const handleToggle = (metricId: number) => {
    setMetricValues((prev) => ({
      ...prev,
      [metricId]: String(prev[metricId]) === "1" ? "0" : "1",
    }));
  };

  const handleSave = async () => {
    if (!metrics || !assessment) return;

    const titleChanged = label.trim() !== assessmentTitle;
    if (titleChanged) {
      try {
        await updateTitleMutation.mutateAsync({ [assessment]: label.trim() });
      } catch {
        return;
      }
    }

    // Only send metrics whose value changed
    const payload = metrics
      .filter(
        (m) => String(metricValues[m.metric_id]) !== String(initialValues[m.metric_id]),
      )
      .map((m) => ({
        metric_id: m.metric_id,
        [assessment]: metricValues[m.metric_id] ?? "0",
      }));

    if (payload.length === 0) {
      onOpenChange(false);
      return;
    }

    updateMetricsMutation.mutate(payload, {
      onSuccess: () => onOpenChange(false),
    });
  };

  const isSaving = updateMetricsMutation.isPending || updateTitleMutation.isPending;

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="sm:max-w-md">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Update Metrics</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Choose which metrics to track for this assessment.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto">
            {/* Assessment label row */}
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="text-sm font-semibold text-slate-600">Label</span>
              <input
                type="text"
                value={label}
                maxLength={15}
                onChange={(e) => setLabel(e.target.value)}
                className="w-40 rounded-xl border border-slate-200 px-3 py-1.5 text-right text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Metrics toggle list — only show metrics where is_show === 1 */}
            <div className="divide-y divide-slate-50">
              {(metrics ?? [])
                // is_show may come as 1 (number) or "1" (string)
                .filter((m) => String(m.is_show) === "1")
                .map((m) => (
                  <label
                    key={m.metric_id}
                    className="flex cursor-pointer items-center justify-between px-4 py-3 transition hover:bg-slate-50"
                  >
                    <span className="text-sm text-slate-700">{m.metric}</span>
                    <input
                      type="checkbox"
                      checked={String(metricValues[m.metric_id]) === "1"}
                      onChange={() => handleToggle(m.metric_id)}
                      className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                    />
                  </label>
                ))}
            </div>
          </div>
        )}

        <ResponsiveModalFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
