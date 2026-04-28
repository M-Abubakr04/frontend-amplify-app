"use client";

import { use } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useAnalyticsReport } from "@/hooks/use-analytics";
import { ReportBuilder } from "@/components/analytics/report-builder";
import type { ReportViewPageProps } from "@/types/analytics";

export function AnalyticsSavedReportRoute({ params }: ReportViewPageProps) {
  const { id } = use(params);
  const numericId = Number(id);

  const { data, isLoading, isError } = useAnalyticsReport(
    isNaN(numericId) ? null : numericId,
  );

  const report = data?.data;

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <p className="text-sm text-slate-500">Loading report...</p>
      </div>
    );
  }

  if (isError || !report) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-full bg-rose-50 p-6">
          <AlertCircle className="h-10 w-10 text-rose-400" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Report not found</p>
          <p className="mt-1 text-sm text-slate-500">
            This report may have been deleted or you don&apos;t have access to it.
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

  return <ReportBuilder reportType={report.type} initialReport={report} />;
}
