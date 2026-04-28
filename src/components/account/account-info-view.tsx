"use client";

import { useState } from "react";

import { useUser } from "@/hooks/use-user";
import type { AccountInfoTabDef, AccountInfoTabId } from "@/types/account";
import { ACCOUNT_INFO_TAB_LABELS } from "@/types/account";
import { UserInfoForm } from "@/components/account/user-info-form";
import { BusinessInfoForm } from "@/components/account/business-info-form";

export function AccountInfoView() {
  const { data: userData } = useUser();
  const user = userData?.data;
  const isClient = user?.roles === "client";

  const [activeTab, setActiveTab] = useState<AccountInfoTabId>("user");

  const tabs: AccountInfoTabDef[] = [
    { id: "user", label: ACCOUNT_INFO_TAB_LABELS.user },
    { id: "business", label: ACCOUNT_INFO_TAB_LABELS.business, hidden: isClient },
  ];

  const visibleTabs = tabs.filter((t) => !t.hidden);

  return (
    <>
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Account Info
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal profile and business details.
        </p>
      </div>

      <div className="flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="no-scrollbar flex overflow-x-auto">
              <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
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
          </div>

          <div className="flex-1 overflow-y-auto p-6 lg:p-8">
            {activeTab === "user" && <UserInfoForm />}
            {activeTab === "business" && !isClient && <BusinessInfoForm />}
          </div>
        </div>
      </div>
    </>
  );
}
