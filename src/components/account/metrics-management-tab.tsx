"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, BarChart3 } from "lucide-react";

import { useAccount } from "@/hooks/use-account";
import {
  useAccountMetrics,
  useUpdateMetric,
  useChangeMeasurementSystem,
} from "@/hooks/use-account-settings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  MetricsManagementMeasurementSelector,
  MetricsManagementMetricCard,
  MetricsManagementMetricRowDesktop,
} from "@/components/account/metrics-management-parts";
import { uniqueAccountMetricCategories } from "@/helpers/account-metrics";

export function MetricsManagementTab() {
  const { data: accountData } = useAccount();
  const { data, isLoading, refetch } = useAccountMetrics();
  const updateMetricMutation = useUpdateMetric();
  const changeMeasurementMutation = useChangeMeasurementSystem();
  const isMobile = useIsMobile();

  const [system, setSystem] = useState(
    accountData?.data?.measurement_system ?? "imperial",
  );

  const handleMeasurementChange = async (newSystem: string) => {
    setSystem(newSystem);
    try {
      await changeMeasurementMutation.mutateAsync({ measurement_system: newSystem });
      toast.success("Measurement system updated");
    } catch {
      setSystem(accountData?.data?.measurement_system ?? "imperial");
    }
  };

  const handleSaveMetric = async (id: number, daysBetween: number, isShow: number) => {
    try {
      await updateMetricMutation.mutateAsync({
        metric_id: id,
        days_between: daysBetween,
        is_show: isShow,
      });
      toast.success("Metric updated");
      refetch();
    } catch {
      // Error toast from hook
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const metrics = data?.data ?? [];
  const categories = uniqueAccountMetricCategories(metrics);

  if (metrics.length === 0) {
    return (
      <div className="space-y-8">
        <MetricsManagementMeasurementSelector
          system={system}
          isPending={changeMeasurementMutation.isPending}
          onChange={handleMeasurementChange}
        />
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
          <div className="rounded-full bg-slate-100 p-4">
            <BarChart3 className="h-8 w-8 text-slate-400" />
          </div>
          <div className="max-w-50 space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              No metrics configured
            </p>
            <p className="text-xs text-slate-500">
              Metrics will appear here once configured.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 pb-20">
        <MetricsManagementMeasurementSelector
          system={system}
          isPending={changeMeasurementMutation.isPending}
          onChange={handleMeasurementChange}
        />
        {categories.map((category) => (
          <section key={category} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                {category}
              </h2>
            </div>
            <div className="grid gap-4">
              {metrics
                .filter((m) => m.category === category)
                .map((item) => (
                  <MetricsManagementMetricCard
                    key={item.id}
                    item={item}
                    onSave={handleSaveMetric}
                  />
                ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10 pb-20">
      <MetricsManagementMeasurementSelector
        system={system}
        isPending={changeMeasurementMutation.isPending}
        onChange={handleMeasurementChange}
      />
      {categories.map((category) => (
        <section key={category} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              {category}
            </h2>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-6 py-4 font-semibold text-slate-700">Metric</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">
                    Days Between
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-slate-700">
                    Show
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics
                  .filter((m) => m.category === category)
                  .map((item) => (
                    <MetricsManagementMetricRowDesktop
                      key={item.id}
                      item={item}
                      onSave={handleSaveMetric}
                    />
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
