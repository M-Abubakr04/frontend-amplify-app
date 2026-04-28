"use client";

import { useState } from "react";

import { useUser } from "@/hooks/use-user";
import { usePrivileges } from "@/hooks/use-account-settings";
import type { AccountSettingsTabDef, AccountSettingsTabId } from "@/types/account";
import {
  ACCOUNT_SETTINGS_CARD_CONTENT_TABS,
  ACCOUNT_SETTINGS_TAB_LABELS,
} from "@/types/account";
import { BrandingTab } from "@/components/account/branding-tab";
import { MetricsManagementTab } from "@/components/account/metrics-management-tab";
import { TestingManagementTab } from "@/components/account/testing-management-tab";
import { ResultsInterpretationTab } from "@/components/account/results-interpretation-tab";
import { IntegrationsTab } from "@/components/account/integrations-tab";
import { UserPrivilegesTab } from "@/components/account/user-privileges-tab";

export function AccountSettingsView() {
  const { data: userData } = useUser();
  const user = userData?.data;
  const isClient = user?.roles === "client";

  const { data: privilegesData, isLoading: privilegesLoading } =
    usePrivileges(!isClient);
  const hasPrivileges = !privilegesLoading && !!privilegesData?.data?.length;

  const [activeTab, setActiveTab] = useState<AccountSettingsTabId>("branding");

  const tabs: AccountSettingsTabDef[] = [
    {
      id: "privileges",
      label: ACCOUNT_SETTINGS_TAB_LABELS.privileges,
      hidden: isClient || !hasPrivileges,
    },
    { id: "metrics", label: ACCOUNT_SETTINGS_TAB_LABELS.metrics, hidden: isClient },
    { id: "testing", label: ACCOUNT_SETTINGS_TAB_LABELS.testing, hidden: isClient },
    { id: "results", label: ACCOUNT_SETTINGS_TAB_LABELS.results, hidden: isClient },
    { id: "branding", label: ACCOUNT_SETTINGS_TAB_LABELS.branding, hidden: isClient },
    {
      id: "integrations",
      label: ACCOUNT_SETTINGS_TAB_LABELS.integrations,
      hidden: isClient,
    },
  ];

  const visibleTabs = tabs.filter((t) => !t.hidden);
  const isCardContent = ACCOUNT_SETTINGS_CARD_CONTENT_TABS.includes(activeTab);

  return (
    <>
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage branding, metrics, testing, integrations, and system configuration.
        </p>
      </div>

      <div className="flex flex-1 flex-col px-4 py-8">
        <div className={`flex flex-col  ${isCardContent ? "flex-1" : ""}`}>
          <div className="border-b border-slate-100 px-0 pt-4 lg:px-6">
            <div className="no-scrollbar overflow-x-auto flex gap-1 rounded-xl bg-slate-100/80 p-1">
              {visibleTabs.map((tab) => (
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

          {isCardContent && (
            <div className="flex-1 overflow-y-auto px-0 p-6 lg:p-8">
              {activeTab === "branding" && !isClient && <BrandingTab />}
              {activeTab === "integrations" && !isClient && <IntegrationsTab />}
            </div>
          )}
        </div>

        {!isCardContent && (
          <div className="mt-8 px-0 lg:px-8">
            {activeTab === "metrics" && !isClient && <MetricsManagementTab />}
            {activeTab === "testing" && !isClient && <TestingManagementTab />}
            {activeTab === "results" && !isClient && <ResultsInterpretationTab />}
            {activeTab === "privileges" && !isClient && hasPrivileges && (
              <UserPrivilegesTab />
            )}
          </div>
        )}
      </div>
    </>
  );
}
