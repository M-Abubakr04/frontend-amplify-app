"use client";

import { useEffect, useState } from "react";

import type { ProfileMetricItem, ProfileMetricUpdatePayload } from "@/types/profiles";

export function useMetricDaysBetween(
  item: ProfileMetricItem,
  onUpdate: (payload: ProfileMetricUpdatePayload) => void,
) {
  const [daysBetween, setDaysBetween] = useState<string>(() =>
    item.days_between != null && item.days_between > 0
      ? String(item.days_between)
      : "0",
  );
  useEffect(() => {
    const next =
      item.days_between != null && item.days_between > 0
        ? String(item.days_between)
        : "0";
    queueMicrotask(() => setDaysBetween(next));
  }, [item.days_between]);
  const numDays = parseInt(daysBetween, 10);
  const daysValue = Number.isNaN(numDays) ? 0 : Math.max(0, numDays);
  const handleBlur = () => {
    onUpdate({
      metric_id: item.metric_id,
      days_between: daysValue,
      is_show: item.is_show ?? 0,
    });
  };
  const handleShowChange = (is_show: number) => {
    onUpdate({ metric_id: item.metric_id, is_show, days_between: daysValue });
  };
  return { daysBetween, setDaysBetween, handleBlur, handleShowChange };
}
