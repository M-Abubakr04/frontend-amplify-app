"use client";

import { SalesPipelinePage } from "@/components/sales/sales-pipeline-page";

export function SalesOpportunitiesPageView() {
  return (
    <SalesPipelinePage
      kind="opportunities"
      title="Opportunities"
      description="Work open packages and active buyers for the month. Review amounts, credit card and opportunity status, and edit notes and expected values alongside your GMS."
    />
  );
}
