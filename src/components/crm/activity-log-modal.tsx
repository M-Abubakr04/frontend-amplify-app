"use client";

import { Loader2 } from "lucide-react";
import { useLogSingle } from "@/hooks/use-crm";
import { Button } from "@/components/ui/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";
import type { ActivityLogModalProps } from "@/types/crm";

export function ActivityLogModal({
  open,
  onOpenChange,
  logId,
  crm,
  accountId,
}: ActivityLogModalProps) {
  const { data, isLoading } = useLogSingle(
    open ? accountId : null,
    open ? crm.id : null,
    open ? logId : null,
  );

  const records = data?.single?.records;

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="max-w-2xl">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Changes Log</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Raw data for log entry #{logId}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="max-h-96 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : records && records.length > 0 ? (
            <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-xs text-slate-700">
              {JSON.stringify(records, null, 2)}
            </pre>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">No records</p>
          )}
        </div>

        <ResponsiveModalFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
