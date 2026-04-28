"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useUser } from "@/hooks/use-user";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { useBillingSubscription } from "@/hooks/use-billing";
import { ConnectionsTab } from "@/components/crm/connections-tab";
import { SettingsTab } from "@/components/crm/settings-tab";
import { ActivityTab } from "@/components/crm/activity-tab";
import { LimitsTab } from "@/components/crm/limits-tab";
import { CRM_CONNECT_TABS } from "@/types/crm";
import type { CrmConnectTabId } from "@/types/crm";

export function AccountCrmConnectPageView() {
  const router = useRouter();
  const { data: userData } = useUser();
  const user = userData?.data;
  const accountId = useAccountId();
  const { data: crmData, isLoading } = useCrmList(accountId);

  const { data: subscriptionData } = useBillingSubscription();
  const enabledCrm = crmData?.list?.find((c) => c.is_enabled);
  const plan = subscriptionData?.data?.plan?.name ?? null;

  const [activeTab, setActiveTab] = useState<CrmConnectTabId>("connections");

  useEffect(() => {
    if (!user || isLoading) return;
    const role = user.roles;
    if (role === "staff" || role === "supervisor") {
      toast.error("User does not have the right roles");
      router.replace("/profile-list");
      return;
    }
    if (crmData?.list?.length && !enabledCrm) {
      toast.error("GMS is not activated yet");
      router.replace("/profile-list");
    }
  }, [user, crmData, enabledCrm, isLoading, router]);

  if (isLoading || !accountId) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!enabledCrm) return null;

  return (
    <>
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          CRM Connect
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your CRM integration, sync settings, activity logs, and API limits.
        </p>
      </div>

      <div className="flex flex-1 flex-col px-4 py-8">
        <div className="border-b border-slate-100 px-0 pt-4 lg:px-6">
          <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1">
            {CRM_CONNECT_TABS.map((tab) => (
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

        <div className="mt-8 px-0 lg:px-6">
          {activeTab === "connections" && (
            <ConnectionsTab crm={enabledCrm} accountId={accountId} />
          )}
          {activeTab === "settings" && (
            <SettingsTab accountId={accountId} plan={plan} />
          )}
          {activeTab === "activity" && (
            <ActivityTab crm={enabledCrm} accountId={accountId} />
          )}
          {activeTab === "limits" && (
            <LimitsTab crm={enabledCrm} accountId={accountId} />
          )}
        </div>
      </div>
    </>
  );
}
