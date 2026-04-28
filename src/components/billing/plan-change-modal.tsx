"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import type { PlanChangeModalProps } from "@/types/billing";
import { useUpdateSubscription } from "@/hooks/use-billing";
import { formatDate } from "@/lib/date-utils";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";

export function PlanChangeModal({
  open,
  onOpenChange,
  plan,
  currentSubscription,
  actionType,
  onSuccess,
}: PlanChangeModalProps) {
  const updateMutation = useUpdateSubscription();
  const [submitting, setSubmitting] = useState(false);

  if (!plan || !currentSubscription) return null;

  const isMonthly = plan.period === "month";
  const nextAmount = isMonthly ? plan.price : (plan.price * 12).toFixed(2);
  const proratedAmount =
    plan.period === currentSubscription.plan?.period ? 0 : Number(nextAmount) * 2;

  const isTrial = currentSubscription.status === "in_trial";
  const trialEnd =
    currentSubscription.subscription_data?.trial_end ||
    currentSubscription.subscription_data?.next_billing_at;
  const nextBillingAt = currentSubscription.next_billing_at;

  const isGymUpgrade = plan.name === "Gym" && currentSubscription.plan?.name !== "Gym";
  const isTrainerDowngrade =
    plan.name === "Trainer" && currentSubscription.plan?.name === "Gym";

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await updateMutation.mutateAsync({ plan_id: plan.id });
      toast.success("Plan updated successfully");
      onSuccess();
      onOpenChange(false);
    } catch {
      // Error toast from hook
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>{actionType} Plan</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Review the changes before confirming.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="space-y-4 px-4 py-2">
          {isTrainerDowngrade && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <strong>Important:</strong> Downgrading to User will remove access to
              Groups and Users features.
            </div>
          )}

          {isTrial && trialEnd ? (
            <p className="text-sm text-slate-700">
              <strong>
                You will be charged ${nextAmount} when your trial period expires on{" "}
                {formatDate(new Date(trialEnd * 1000).toISOString())}, then $
                {nextAmount} every {plan.period} until you cancel.
              </strong>
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-slate-700">
                <strong>
                  You will be charged a prorated amount of ${proratedAmount} for the
                  rest of this billing period, then ${nextAmount} every {plan.period}{" "}
                  until you cancel.
                </strong>
              </p>
              {nextBillingAt > 0 && (
                <p className="text-sm text-slate-500">
                  You will be charged again on a <strong>{plan.period} basis</strong>,
                  starting on {formatDate(new Date(nextBillingAt * 1000).toISOString())}
                  .
                </p>
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">New plan</span>
              <span className="font-semibold text-slate-900">{plan.title}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-slate-600">Active profiles</span>
              <span className="font-semibold text-slate-900">
                {plan.active_profiles}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-slate-600">Price</span>
              <span className="font-semibold text-slate-900">
                ${plan.price}/mo {!isMonthly && "(billed annually)"}
              </span>
            </div>
          </div>

          {isGymUpgrade && (
            <p className="text-xs text-slate-500">
              Upgrading to Gym gives you access to Groups and Users management features.
            </p>
          )}
        </div>

        <ResponsiveModalFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${
              actionType === "Downgrade"
                ? "bg-red-500 hover:bg-red-600"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm {actionType}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
