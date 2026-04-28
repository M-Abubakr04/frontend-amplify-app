"use client";

import { SalesPipelinePage } from "@/components/sales/sales-pipeline-page";

export function SalesSessionPageView() {
  return (
    <SalesPipelinePage
      kind="sessions"
      title="Session"
      description="Track session goals, completed visits, and session notes per profile for the month. Switch Active, Archived, or All to narrow the list."
      showProfileStatusTabs
    />
  );
}
