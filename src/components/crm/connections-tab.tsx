"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useCrmSingle } from "@/hooks/use-crm";
import { Button } from "@/components/ui/button";
import { DeactivateModal } from "./deactivate-modal";
import type { CrmConnectionsTabProps } from "@/types/crm";

export function ConnectionsTab({ crm, accountId }: CrmConnectionsTabProps) {
  const { data, isLoading } = useCrmSingle(accountId, crm.id);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const single = data?.single;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const rows = [
    { label: "GMS", value: single?.title || "—" },
    { label: "Locations", value: single?.locations_count ?? "—" },
    {
      label: "Status",
      value: single?.is_activated ? "Active" : "Not Active",
    },
    {
      label: "Last Sync",
      value: single?.last_sync
        ? new Date(single.last_sync).toLocaleString("en-US")
        : "Sync has not happened yet",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white">
        {rows.map((row, i) => (
          <div
            key={row.label}
            className={`flex items-center justify-between px-6 py-4 ${i < rows.length - 1 ? "border-b border-slate-100" : ""}`}
          >
            <span className="text-sm font-medium text-slate-500">{row.label}</span>
            <span className="text-sm font-semibold text-slate-900">{row.value}</span>
          </div>
        ))}
      </div>

      <Button variant="destructive" onClick={() => setDeactivateOpen(true)}>
        Deactivate
      </Button>

      <DeactivateModal
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        crm={crm}
        accountId={accountId}
      />
    </div>
  );
}
