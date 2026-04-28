"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { downloadInvoice } from "@/hooks/use-billing";
import { formatDate } from "@/lib/date-utils";
import { BillingInvoiceStatusBadge } from "@/components/billing/billing-invoice-status-badge";
import type { BillingInvoice } from "@/types/billing";

export function BillingInvoiceRow({ item }: { item: BillingInvoice }) {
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
    <tr className="transition-colors hover:bg-slate-50/50">
      <td className="px-6 py-4 text-sm text-slate-700">
        {formatDate(new Date(item.date * 1000).toISOString())}
      </td>
      <td className="px-6 py-4">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-60"
        >
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {item.id}
        </button>
      </td>
      <td className="px-6 py-4 text-sm text-slate-700">{item.product}</td>
      <td className="px-6 py-4 text-sm font-medium text-slate-900">
        ${Math.floor(item.total / 100)}
      </td>
      <td className="px-6 py-4">
        <BillingInvoiceStatusBadge status={item.status} />
      </td>
    </tr>
  );
}
