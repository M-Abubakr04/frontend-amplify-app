"use client";

import { useApiFetch, useApiMutation } from "./api-hook";
import { apiClient } from "@/lib/api-client";
import type {
  BillingPlansResponse,
  BillingSubscriptionResponse,
  BillingInvoicesResponse,
  InvoiceDownloadResponse,
  UpdateSubscriptionPayload,
  ApplyCouponPayload,
} from "@/types/billing";

export function useBillingPlans() {
  return useApiFetch<BillingPlansResponse>({
    key: ["billing-plans"],
    url: "billing/plans",
  });
}

export function useBillingSubscription() {
  return useApiFetch<BillingSubscriptionResponse>({
    key: ["billing-subscription"],
    url: "billing/customer/subscription",
  });
}

export function useBillingInvoices() {
  return useApiFetch<BillingInvoicesResponse>({
    key: ["billing-invoices"],
    url: "billing/customer/invoices?sort_date=desc",
  });
}

export function useUpdateSubscription() {
  return useApiMutation<BillingSubscriptionResponse, UpdateSubscriptionPayload>({
    method: "PUT",
    url: "billing/customer/subscription",
    invalidateKeys: ["billing-subscription", "billing-plans"],
  });
}

export function useApplyCoupon() {
  return useApiMutation<{ applied: boolean }, ApplyCouponPayload>({
    method: "POST",
    url: "billing/customer/subscription/apply-coupon",
    invalidateKeys: ["billing-subscription"],
    showSuccessToast: false,
  });
}

export async function downloadInvoice(invoiceId: string): Promise<void> {
  const res = await apiClient.get<InvoiceDownloadResponse>(
    `billing/customer/invoices/download?invoice_id=${invoiceId}`,
  );
  const url = res.data?.data?.download_url;
  if (!url) return;
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("target", "_blank");
  link.setAttribute("download", `${invoiceId}.pdf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
