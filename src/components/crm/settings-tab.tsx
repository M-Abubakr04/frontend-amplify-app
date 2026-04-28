"use client";

import { useMemo, useState } from "react";
import { Loader2, Check } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  useCrmList,
  useDeletionStrategy,
  useUpdateDeletionStrategy,
} from "@/hooks/use-crm";
import { GYM_CHECKBOXES, ENTERPRISE_CHECKBOXES } from "@/helpers/crm";
import type {
  CrmSettingsTabProps,
  DeletionStrategy,
  DeletionMapping,
} from "@/types/crm";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function SettingsTab({ accountId, plan }: CrmSettingsTabProps) {
  const { data: crmData } = useCrmList(accountId);
  const enabledCrm = crmData?.list?.find((c) => c.is_enabled);
  const crmId = enabledCrm?.id ?? null;

  const { data: strategyData, isLoading } = useDeletionStrategy(accountId, crmId);
  const updateMutation = useUpdateDeletionStrategy();

  const defaultStrategy: DeletionStrategy = useMemo(
    () => ({
      is_delete_records: false,
      mappings: [
        { sync_type: "groups", enabled: false },
        { sync_type: "profiles", enabled: false },
        { sync_type: "users", enabled: false },
        { sync_type: "events", enabled: false },
      ],
    }),
    [],
  );

  const [localOverride, setLocalOverride] = useState<DeletionStrategy | null>(null);

  const strategy = localOverride ?? strategyData?.list ?? defaultStrategy;

  const checkBoxes =
    plan === "Enterprise"
      ? ENTERPRISE_CHECKBOXES
      : plan === "Gym"
        ? GYM_CHECKBOXES
        : [];

  const handleSwitchToggle = () => {
    if (!crmId) return;
    const newValue = !strategy.is_delete_records;
    const data: DeletionStrategy = {
      is_delete_records: newValue,
      mappings: strategy.mappings.map((m) => ({
        ...m,
        enabled: newValue,
      })),
    };
    setLocalOverride(data);
    updateMutation.mutate({ accountId, crmId, data });
  };

  const handleCheckToggle = (syncType: DeletionMapping["sync_type"]) => {
    if (!crmId) return;
    const data: DeletionStrategy = {
      ...strategy,
      mappings: strategy.mappings.map((m) =>
        m.sync_type === syncType ? { ...m, enabled: !m.enabled } : m,
      ),
    };
    setLocalOverride(data);
    updateMutation.mutate({ accountId, crmId, data });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">Sync Deleted Records</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Delete TrainerMetrics record when the corresponding record is deleted in
              GMS.
            </p>
          </div>
          <Switch
            checked={strategy.is_delete_records}
            onCheckedChange={handleSwitchToggle}
            disabled={updateMutation.isPending}
          />
        </div>
      </div>

      {checkBoxes.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {checkBoxes.map((cb) => {
            const mapping = strategy.mappings.find((m) => m.sync_type === cb.value);
            const isEnabled = mapping?.enabled ?? false;
            const isDisabled = !strategy.is_delete_records || updateMutation.isPending;

            return (
              <TooltipProvider key={cb.value}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <label
                      className={`flex items-center gap-3 px-6 py-4 ${isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isEnabled}
                        onClick={() => !isDisabled && handleCheckToggle(cb.value)}
                        disabled={isDisabled}
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all",
                          isEnabled
                            ? "border-blue-600 bg-blue-600"
                            : "border-slate-300 bg-white",
                        )}
                      >
                        {isEnabled && (
                          <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                        )}
                      </button>
                      <span className="text-sm text-slate-700">{cb.name}</span>
                    </label>
                  </TooltipTrigger>
                  {!strategy.is_delete_records && (
                    <TooltipContent>
                      <p>Sync Deleted Records must be enabled first</p>
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      )}
    </div>
  );
}
