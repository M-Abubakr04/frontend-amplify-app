"use client";

import { useState } from "react";
import { CreditCard, Loader2, Tag } from "lucide-react";

import { useBillingSubscription } from "@/hooks/use-billing";
import { billingAddonLabel } from "@/helpers/billing";
import { formatDate } from "@/lib/date-utils";
import { CouponModal } from "@/components/billing/coupon-modal";

export function BillingYourPlanTab() {
  const {
    data: subData,
    isLoading: subLoading,
    refetch: refetchSub,
  } = useBillingSubscription();

  const [couponModal, setCouponModal] = useState(false);

  const subscription = subData?.data ?? null;
  const currentPlan = subscription?.plan ?? null;
  const paymentSource = subscription?.payment_source ?? null;
  const coupon =
    subscription?.subscription_data?.coupon ||
    subscription?.subscription_data?.coupons?.[0]?.coupon_id ||
    null;
  const trialEnd = subscription?.subscription_data?.trial_end ?? null;
  const planAmount = subscription?.subscription_data?.plan_amount ?? 0;
  const nextBillingAt = subscription?.next_billing_at ?? 0;
  const addons = subscription?.subscription_data?.addons ?? [];

  if (subLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="grid gap-6 sm:grid-cols-2 lg:w-2/3 xl:w-1/2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
          <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Current Plan
            </p>
          </div>
          <div className="p-5">
            {currentPlan ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-600">Plan</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {currentPlan.title} ({currentPlan.period})
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-600">Profile Limit</span>
                  <span className="font-semibold text-slate-900">
                    {currentPlan.active_profiles}
                  </span>
                </div>
                {coupon && (
                  <div className="flex justify-between gap-4">
                    <span className="font-medium text-slate-600">Coupon</span>
                    <span className="font-semibold text-emerald-700">{coupon}</span>
                  </div>
                )}
                {trialEnd && planAmount !== 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="font-medium text-slate-600">
                      On free trial until
                    </span>
                    <span className="font-semibold text-amber-600">
                      {formatDate(new Date(trialEnd * 1000).toISOString())}
                    </span>
                  </div>
                )}
                {addons.map((addon) => (
                  <div key={addon.id} className="flex justify-between gap-4">
                    <span className="font-medium text-slate-600">Addon</span>
                    <span className="font-semibold text-slate-900">
                      {billingAddonLabel(addon.id)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No active plan</p>
            )}
            {!coupon && (
              <button
                type="button"
                onClick={() => setCouponModal(true)}
                className="mt-4 flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <Tag className="h-3 w-3" /> Add Coupon
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
          <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment
            </p>
          </div>
          <div className="p-5">
            {paymentSource ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="font-semibold text-slate-900">
                    {paymentSource.masked_number}
                  </span>
                </div>
                <p className="text-slate-600 capitalize">{paymentSource.card_type}</p>
                <p className="text-slate-600">
                  Expires {paymentSource.month}/{paymentSource.year}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No payment method on file</p>
            )}
            {currentPlan &&
              currentPlan.id !== 1 &&
              planAmount !== 0 &&
              nextBillingAt > 0 && (
                <p className="mt-3 text-sm text-slate-600">
                  Next due:{" "}
                  <span className="font-semibold text-slate-900">
                    {formatDate(new Date(nextBillingAt * 1000).toISOString())}
                  </span>
                </p>
              )}
            <button
              type="button"
              disabled
              title="Payment updates require Chargebee integration"
              className="mt-4 rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-400 cursor-not-allowed"
            >
              Update
            </button>
          </div>
        </div>
      </div>

      <CouponModal
        open={couponModal}
        onOpenChange={setCouponModal}
        onSuccess={() => refetchSub()}
      />
    </div>
  );
}
