"use client";

import { toast } from "sonner";
import { Loader2, FileText } from "lucide-react";

import {
  useAccountInterpretations,
  useUpdateInterpretation,
} from "@/hooks/use-account-settings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { ACCOUNT_INTERPRETATION_TEXT_MIN } from "@/types/account";
import { groupAccountInterpretationsByCategory } from "@/helpers/account-interpretation";
import {
  InterpretationCard,
  InterpretationTextarea,
} from "@/components/account/results-interpretation-parts";

export function ResultsInterpretationTab() {
  const { data, isLoading, refetch } = useAccountInterpretations();
  const updateMutation = useUpdateInterpretation();
  const isMobile = useIsMobile();

  const handleSave = async (id: number, value: string) => {
    if (value.length > 0 && value.length < ACCOUNT_INTERPRETATION_TEXT_MIN) return;
    try {
      await updateMutation.mutateAsync({ id, value });
      toast.success("Interpretation updated");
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

  const interpretations = data?.data ?? [];

  if (interpretations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <FileText className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            No interpretations configured
          </p>
          <p className="text-xs text-slate-500">
            Results interpretations will appear here once metrics are configured.
          </p>
        </div>
      </div>
    );
  }

  const grouped = groupAccountInterpretationsByCategory(interpretations);

  if (isMobile) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 pb-20">
        {Object.entries(grouped).map(([category, items]) => (
          <section key={category} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                {category}
              </h2>
            </div>
            <div className="grid gap-4">
              {items.map((item) => (
                <InterpretationCard key={item.id} item={item} onSave={handleSave} />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10 pb-20">
      {Object.entries(grouped).map(([category, items]) => (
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
                  <th className="w-52 px-6 py-4 font-semibold text-slate-700">
                    Metric
                  </th>
                  <th className="px-6 py-4 font-semibold text-slate-700">
                    Interpretation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-6 py-4 align-top font-medium text-slate-800">
                      {item.metric}
                    </td>
                    <td className="px-6 py-4">
                      <InterpretationTextarea item={item} onSave={handleSave} />
                    </td>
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
