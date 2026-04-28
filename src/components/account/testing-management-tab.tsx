"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, ClipboardList } from "lucide-react";

import {
  useAccountMetrics,
  useAccountAssessments,
  useUpdateMetric,
  useUpdateAccountAssessment,
} from "@/hooks/use-account-settings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { AccountAssessment, AccountAssessmentKey } from "@/types/account";
import {
  ACCOUNT_ASSESSMENT_DEFAULT_TITLES,
  ACCOUNT_ASSESSMENT_KEYS,
} from "@/types/account";
import { TestingManagementMetricCard } from "@/components/account/testing-management-metric-card";
import { uniqueAccountMetricCategories } from "@/helpers/account-metrics";

export function TestingManagementTab() {
  const { data: metricsData, isLoading: metricsLoading, refetch } = useAccountMetrics();
  const { data: assessData, isLoading: assessLoading } = useAccountAssessments();
  const updateMetricMutation = useUpdateMetric();
  const updateAssessmentMutation = useUpdateAccountAssessment();
  const isMobile = useIsMobile();

  const serverTitles: AccountAssessment =
    assessData?.data?.[0] ?? ACCOUNT_ASSESSMENT_DEFAULT_TITLES;
  const [localTitles, setLocalTitles] = useState<Partial<AccountAssessment>>({});
  const assessmentTitles: AccountAssessment = { ...serverTitles, ...localTitles };

  const handleSaveHeader = async (
    key: AccountAssessmentKey,
    val: string,
    revert: string,
  ) => {
    setLocalTitles((t) => ({ ...t, [key]: val }));
    try {
      await updateAssessmentMutation.mutateAsync({ [key]: val });
      toast.success("Assessment column updated");
      setLocalTitles((t) => {
        const next = { ...t };
        delete next[key];
        return next;
      });
    } catch {
      setLocalTitles((t) => ({ ...t, [key]: revert }));
    }
  };

  const handleToggle = async (
    metricId: number,
    key: AccountAssessmentKey,
    newVal: number,
  ) => {
    try {
      await updateMetricMutation.mutateAsync({ metric_id: metricId, [key]: newVal });
      toast.success("Testing updated");
      refetch();
    } catch {
      // Error toast from hook
    }
  };

  const isLoading = metricsLoading || assessLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const metrics = metricsData?.data ?? [];
  const categories = uniqueAccountMetricCategories(metrics);

  if (metrics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <ClipboardList className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">No metrics configured</p>
          <p className="text-xs text-slate-500">
            Add metrics to configure testing assignments.
          </p>
        </div>
      </div>
    );
  }

  // Mobile: flat section list + flat metric cards
  if (isMobile) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 pb-20">
        {/* Assessment column name editor — flat, no surrounding card */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Assessment Columns
            </h2>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {ACCOUNT_ASSESSMENT_KEYS.map((key) => (
              <input
                key={key}
                type="text"
                value={String(assessmentTitles[key] ?? key)}
                maxLength={15}
                onChange={(e) =>
                  setLocalTitles((t) => ({ ...t, [key]: e.target.value }))
                }
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (!val || val.length < 2) {
                    toast.error("At least 2 characters");
                    setLocalTitles((t) => {
                      const next = { ...t };
                      delete next[key];
                      return next;
                    });
                    return;
                  }
                  handleSaveHeader(key, val, String(serverTitles[key] ?? key));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-center text-xs font-bold uppercase tracking-wide text-slate-600 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            ))}
          </div>
        </div>

        {/* Category sections with flat metric cards */}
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
                  <TestingManagementMetricCard
                    key={item.id}
                    item={item}
                    assessmentTitles={assessmentTitles}
                    onToggle={handleToggle}
                  />
                ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  // Desktop: category sections each with a rounded table
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10 pb-20">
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
                  {ACCOUNT_ASSESSMENT_KEYS.map((key) => (
                    <th key={key} className="px-4 py-4 text-center">
                      <input
                        type="text"
                        value={String(assessmentTitles[key] ?? key)}
                        maxLength={15}
                        onChange={(e) =>
                          setLocalTitles((t) => ({ ...t, [key]: e.target.value }))
                        }
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (!val || val.length < 2) {
                            toast.error("At least 2 characters");
                            setLocalTitles((t) => {
                              const next = { ...t };
                              delete next[key];
                              return next;
                            });
                            return;
                          }
                          handleSaveHeader(key, val, String(serverTitles[key] ?? key));
                        }}
                        className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-center text-xs font-bold uppercase tracking-wide text-slate-600 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics
                  .filter((m) => m.category === category)
                  .map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/50"
                    >
                      <td className="px-6 py-4 font-medium text-slate-800">
                        {item.metric}
                      </td>
                      {ACCOUNT_ASSESSMENT_KEYS.map((key) => (
                        <td key={key} className="px-4 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={(item.pivot[key] as number) === 1}
                            onChange={() =>
                              handleToggle(
                                item.id,
                                key,
                                (item.pivot[key] as number) === 1 ? 0 : 1,
                              )
                            }
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
