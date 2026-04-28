"use client";

import CreateFormPage from "@/components/forms/CreateFormModal";
import { useFormDetail } from "@/hooks/use-forms";
import { AlertCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";

export function FormsEditIdPageView() {
  const params = useParams();
  const id = Number(params.id);
  const { data: formDetail, isLoading, isError, refetch } = useFormDetail(id);
  const router = useRouter();
  if (isLoading)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
        <p className="animate-pulse text-sm font-medium text-slate-500">
          Loading form...
        </p>
      </div>
    );
  if (isError || !formDetail)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
        <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">
            Unable to load form
          </h3>
          <p className="mx-auto max-w-xs text-sm text-slate-500">
            We couldn&apos;t find this form. Please check your internet connection.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Try Again
        </button>
        <button
          onClick={() => router.push("/forms")}
          className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Back to forms
        </button>
      </div>
    );

  return <CreateFormPage mode="edit" form={formDetail} />;
}
