"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useSyncSettings, useUpdateSyncSettings } from "@/hooks/use-crm";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { CrmSyncSettingsRowDef, CrmSyncTabProps, SyncSettings } from "@/types/crm";

export function SyncTab({ crm, accountId, module, moduleLabel }: CrmSyncTabProps) {
  const { data, isLoading } = useSyncSettings(accountId, crm.id, module);
  const updateMutation = useUpdateSyncSettings();

  const defaultSettings: SyncSettings = useMemo(
    () => ({
      is_sync_polling: false,
      is_sync_pushing: false,
      is_inbound_create: false,
      is_inbound_update: false,
      is_outbound_create: false,
      is_outbound_update: false,
    }),
    [],
  );

  const [localOverride, setLocalOverride] = useState<SyncSettings | null>(null);

  const settings = localOverride ?? data?.list ?? defaultSettings;

  const handleToggle = (key: keyof SyncSettings) => {
    const updated = { ...settings, [key]: !settings[key] };
    setLocalOverride(updated);
    updateMutation.mutate({ accountId, crmId: crm.id, module, data: updated });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const isInboundCreateDisabled = module !== "events";

  const sections: { title: string; rows: CrmSyncSettingsRowDef[] }[] = [
    {
      title: "SYNC",
      rows: [
        {
          key: "is_sync_polling",
          title: "Polling",
          description: `Periodically poll GMS for new and changed ${moduleLabel}s`,
          disabled: !settings.is_inbound_update,
          tooltip: !settings.is_inbound_update
            ? "Inbound Update must be enabled"
            : undefined,
        },
        {
          key: "is_sync_pushing",
          title: "Pushing",
          description: "Automatically push changes to GMS",
          disabled: true,
        },
      ],
    },
    {
      title: "INBOUND",
      rows: [
        {
          key: "is_inbound_create",
          title: "Inbound Create",
          description: `Create new ${moduleLabel}s`,
          disabled: isInboundCreateDisabled,
        },
        {
          key: "is_inbound_update",
          title: "Inbound Update",
          description: `Update existing ${moduleLabel}s`,
        },
      ],
    },
    {
      title: "OUTBOUND",
      rows: [
        {
          key: "is_outbound_create",
          title: "Outbound Create",
          description: `Create new ${moduleLabel}s`,
          disabled: true,
        },
        {
          key: "is_outbound_update",
          title: "Outbound Update",
          description: `Update existing ${moduleLabel}s`,
          disabled: true,
        },
      ],
    },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {sections.map((section) => (
        <div
          key={section.title}
          className="rounded-xl border border-slate-200 bg-white"
        >
          <div className="border-b border-slate-100 px-5 py-3">
            <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              {section.title}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {section.rows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between px-5 py-4"
              >
                <div className="mr-4">
                  <p className="text-sm font-medium text-slate-900">{row.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{row.description}</p>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        <Switch
                          checked={!!settings[row.key]}
                          onCheckedChange={() => handleToggle(row.key)}
                          disabled={row.disabled || updateMutation.isPending}
                        />
                      </div>
                    </TooltipTrigger>
                    {row.tooltip && (
                      <TooltipContent>
                        <p>{row.tooltip}</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
