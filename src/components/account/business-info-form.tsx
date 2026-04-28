"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { useAccount } from "@/hooks/use-account";
import { useUpdateAccount } from "@/hooks/use-account-settings";
import {
  businessInfoFormSchema,
  type BusinessInfoFormValues,
} from "@/lib/account-forms";

export function BusinessInfoForm() {
  const { data: accountData, isLoading } = useAccount();
  const updateMutation = useUpdateAccount();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BusinessInfoFormValues>({
    resolver: zodResolver(businessInfoFormSchema),
    defaultValues: {
      company_name: "",
      phone: "",
      addressLine: "",
      city: "",
      state: "",
      postCode: "",
      website: "",
    },
  });

  useEffect(() => {
    if (accountData?.data) {
      const acc = accountData.data;
      const addr = acc.address;
      reset({
        company_name: acc.company_name ?? "",
        phone: acc.phone ?? "",
        addressLine: addr?.addressLine ?? "",
        city: addr?.city ?? "",
        state: addr?.state ?? "",
        postCode: addr?.postCode ?? "",
        website: addr?.website ?? "",
      });
    }
  }, [accountData, reset]);

  const onSubmit = async (values: BusinessInfoFormValues) => {
    try {
      await updateMutation.mutateAsync({
        company_name: values.company_name,
        phone: values.phone,
        address: {
          addressLine: values.addressLine,
          city: values.city,
          state: values.state,
          postCode: values.postCode,
          website: values.website,
        },
      });
      toast.success("Business info updated successfully");
    } catch {
      // Error toast handled by hook
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Company name</label>
          <input
            {...register("company_name")}
            placeholder="Acme Fitness"
            maxLength={50}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.company_name && (
            <p className="text-xs text-red-500">{errors.company_name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Phone</label>
          <input
            {...register("phone")}
            type="tel"
            placeholder="+1 (555) 000-0000"
            maxLength={19}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.phone && (
            <p className="text-xs text-red-500">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-slate-700">Address</label>
        <input
          {...register("addressLine")}
          placeholder="123 Main St"
          maxLength={120}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
        {errors.addressLine && (
          <p className="text-xs text-red-500">{errors.addressLine.message}</p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">City</label>
          <input
            {...register("city")}
            placeholder="San Francisco"
            maxLength={50}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.city && <p className="text-xs text-red-500">{errors.city.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">State</label>
          <input
            {...register("state")}
            placeholder="CA"
            maxLength={50}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.state && (
            <p className="text-xs text-red-500">{errors.state.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Zip code</label>
          <input
            {...register("postCode")}
            placeholder="94103"
            maxLength={5}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.postCode && (
            <p className="text-xs text-red-500">{errors.postCode.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-slate-700">Website</label>
        <input
          {...register("website")}
          type="url"
          placeholder="https://yoursite.com"
          maxLength={253}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
        {errors.website && (
          <p className="text-xs text-red-500">{errors.website.message}</p>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting || updateMutation.isPending}
          className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
