"use client";

import { AnalyticsSavedReportRoute } from "@/components/analytics/analytics-saved-report-route";
import type { ReportViewPageProps } from "@/types/analytics";

export default function ReportViewPage(props: ReportViewPageProps) {
  return <AnalyticsSavedReportRoute {...props} />;
}
