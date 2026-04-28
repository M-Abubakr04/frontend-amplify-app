"use client";

import { use } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useAnalyticsReportType } from "@/hooks/use-analytics";
import { ReportBuilder } from "@/components/analytics/report-builder";
import type { NewReportPageProps } from "@/types/analytics";

export function AnalyticsNewReportRoute({ params }: NewReportPageProps) {
  const { typeId } = use(params);
  const numericTypeId = Number(typeId);

  const { data, isLoading, isError } = useAnalyticsReportType(
    isNaN(numericTypeId) ? null : numericTypeId,
  );

  const reportType = data?.data;

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <p className="text-sm text-slate-500">Loading report type...</p>
      </div>
    );
  }

  if (isError || !reportType) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-full bg-rose-50 p-6">
          <AlertCircle className="h-10 w-10 text-rose-400" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Report type not found</p>
          <p className="mt-1 text-sm text-slate-500">
            The report type you selected could not be loaded.
          </p>
        </div>
        <Link
          href="/analytics/reports-list"
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to Reports
        </Link>
      </div>
    );
  }

  return <ReportBuilder reportType={reportType} />;
}
