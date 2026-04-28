"use client";

import { AnalyticsNewReportRoute } from "@/components/analytics/analytics-new-report-route";
import type { NewReportPageProps } from "@/types/analytics";

export default function NewReportPage(props: NewReportPageProps) {
  return <AnalyticsNewReportRoute {...props} />;
}
