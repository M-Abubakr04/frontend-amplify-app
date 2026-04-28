"use client";

import { SalesPipelinePage } from "@/components/sales/sales-pipeline-page";

export function SalesLeadsPageView() {
  return (
    <SalesPipelinePage
      kind="leads"
      title="Leads"
      description="See who is entering your pipeline this month. Filter by group and staff, search by name, and keep lead notes up to date when you are online."
    />
  );
}
