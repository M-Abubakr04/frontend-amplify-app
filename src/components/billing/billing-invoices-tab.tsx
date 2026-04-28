"use client";

import { Loader2, Receipt } from "lucide-react";

import { useBillingInvoices } from "@/hooks/use-billing";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BillingInvoiceCard } from "@/components/billing/billing-invoice-card";
import { BillingInvoiceRow } from "@/components/billing/billing-invoice-row";

export function BillingInvoicesTab() {
  const { data, isLoading } = useBillingInvoices();
  const isMobile = useIsMobile();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const invoices = data?.data?.data ?? [];

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <Receipt className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">No invoices yet</p>
          <p className="text-xs text-slate-500">
            Your billing invoices will appear here.
          </p>
        </div>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 pb-20">
        {invoices.map((item) => (
          <BillingInvoiceCard key={item.id} item={item} />
        ))}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-6 py-4 font-semibold text-slate-700">Date</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Invoice ID</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Product</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Total</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map((item) => (
              <BillingInvoiceRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
