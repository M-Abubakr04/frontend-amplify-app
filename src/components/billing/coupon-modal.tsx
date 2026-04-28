"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import type { CouponModalProps } from "@/types/billing";
import { useApplyCoupon } from "@/hooks/use-billing";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";

export function CouponModal({ open, onOpenChange, onSuccess }: CouponModalProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const applyCoupon = useApplyCoupon();

  const handleClose = () => {
    setCode("");
    setError("");
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      setError("Please enter a coupon code");
      return;
    }
    setError("");
    try {
      const res = await applyCoupon.mutateAsync({ coupon: code.trim() });
      if (res?.applied) {
        toast.success("Coupon applied successfully");
        onSuccess();
        handleClose();
      } else {
        setError("Coupon not found or invalid");
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { errors?: { coupon?: string[] } } };
      };
      const msg = apiErr?.response?.data?.errors?.coupon?.[0];
      setError(msg || "Coupon not found");
    }
  };

  return (
    <ResponsiveModal open={open} onOpenChange={handleClose}>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Apply Coupon</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Enter your coupon code to apply a discount.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="px-4 py-2">
          <input
            type="text"
            placeholder="Enter coupon code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError("");
            }}
            className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/20 ${
              error
                ? "border-red-300 focus:border-red-400"
                : "border-slate-200 focus:border-blue-400"
            } bg-white text-slate-700 placeholder:text-slate-400`}
          />
          {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>

        <ResponsiveModalFooter>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            disabled={applyCoupon.isPending}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={applyCoupon.isPending}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {applyCoupon.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Apply Coupon
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
