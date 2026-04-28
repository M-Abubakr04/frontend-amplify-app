"use client";

import { useState } from "react";

import { BillingYourPlanTab } from "@/components/billing/billing-your-plan-tab";
import { BillingInvoicesTab } from "@/components/billing/billing-invoices-tab";
import type { BillingTabDef, BillingTabId } from "@/types/billing";
import { BILLING_TAB_LABELS } from "@/types/billing";

export function AccountBillingView() {
  const [activeTab, setActiveTab] = useState<BillingTabId>("plan");

  const tabs: BillingTabDef[] = [
    { id: "plan", label: BILLING_TAB_LABELS.plan },
    { id: "invoices", label: BILLING_TAB_LABELS.invoices },
  ];

  return (
    <>
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Billing
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your subscription plan and view invoices.
        </p>
      </div>

      <div className="flex flex-1 flex-col px-4 py-8">
        <div className="flex flex-col">
          <div className="border-b border-slate-100 px-0 pt-4 lg:px-6">
            <div className="no-scrollbar flex w-fit gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                    activeTab === tab.id
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                      : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 px-0 lg:px-8">
          {activeTab === "plan" && <BillingYourPlanTab />}
          {activeTab === "invoices" && <BillingInvoicesTab />}
        </div>
      </div>
    </>
  );
}
