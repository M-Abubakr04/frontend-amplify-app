"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { downloadInvoice } from "@/hooks/use-billing";
import { formatDate } from "@/lib/date-utils";
import { BillingInvoiceStatusBadge } from "@/components/billing/billing-invoice-status-badge";
import type { BillingInvoice } from "@/types/billing";

export function BillingInvoiceCard({ item }: { item: BillingInvoice }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadInvoice(item.id);
    } catch {
      toast.error("Failed to download invoice");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            {formatDate(new Date(item.date * 1000).toISOString())}
          </p>
          <p className="mt-0.5 truncate font-semibold text-slate-900">{item.product}</p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            ${Math.floor(item.total / 100)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <BillingInvoiceStatusBadge status={item.status} />
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Download className="h-3 w-3" />
            )}
            Download
          </button>
        </div>
      </div>
      <p className="mt-2 truncate text-xs text-slate-400">{item.id}</p>
    </div>
  );
}
