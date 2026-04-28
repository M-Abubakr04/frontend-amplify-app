"use client";

import CreateFormPage from "@/components/forms/CreateFormModal";
import { useFormDetail } from "@/hooks/use-forms";
import { useSearchParams } from "next/navigation";

export function FormsCreatePageView() {
  const searchParams = useSearchParams();
  const from = Number(searchParams.get("from"));
  const { data: formDetail, isLoading } = useFormDetail(from);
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
  return <CreateFormPage mode="create" duplicateId={from ?? null} form={formDetail} />;
}
