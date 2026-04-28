"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { AppFooter } from "@/components/app-footer";
import { BottomNav, MOCK_IS_CLIENT } from "@/components/bottom-nav";
import { useAccount } from "@/hooks/use-account";
import { useUser } from "@/hooks/use-user";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import type { LegalType } from "@/types/components/common";
import { useOnlineStatus } from "@/lib/online-status";
import { RefreshCw } from "lucide-react";

import { AuthGuard } from "@/components/app-shell/auth-guard";
import { ReconnectRefetch } from "@/components/app-shell/reconnect-refetch";
import { canAccessFeature, normalizeAppRole } from "@/helpers/feature-permissions";
import {
  fallbackForRoute,
  GUARDED_ROUTES,
  routeMatches,
} from "@/helpers/route-permissions";
import { toast } from "sonner";
import { useProfilesList } from "@/hooks/use-profiles-list";

const MobileSidebar = dynamic(
  () =>
    import("@/components/mobile-sidebar").then((m) => ({ default: m.MobileSidebar })),
  { ssr: false },
);

const TermsContent = dynamic(
  () =>
    import("@/components/legal/terms-content").then((m) => ({
      default: m.TermsContent,
    })),
  { ssr: false },
);

const PrivacyContent = dynamic(
  () =>
    import("@/components/legal/privacy-content").then((m) => ({
      default: m.PrivacyContent,
    })),
  { ssr: false },
);

export function AppShellLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState<LegalType>(null);
  const { syncing } = useOnlineStatus();
  const router = useRouter();
  const pathname = usePathname();
  useAccount(true);
  const { data: userData } = useUser(true);
  const role = useMemo(
    () => normalizeAppRole(userData?.data?.roles),
    [userData?.data?.roles],
  );
  const { data: profilesListData } = useProfilesList({
    page: 1,
    perPage: 10,
    status: null,
    tab: "all",
  });
  useEffect(() => {
    if (pathname.startsWith("/sales")) return;
    if (!role) return;
    if (role === "client" && !profilesListData) return;
    const matched = GUARDED_ROUTES.find((r) => routeMatches(pathname, r.href));
    if (!matched) return;
    console.log("Access", canAccessFeature("user", matched.feature));
    if (canAccessFeature(role, matched.feature)) return;
    const fallback = fallbackForRoute(
      pathname,
      role,
      profilesListData?.data.profiles[0].profile_id,
    );
    if (fallback !== pathname) {
      router.replace(fallback);
      if (role !== "client") toast.error("You do not have access to this page");
    }
  }, [pathname, role, router, profilesListData]);

  const legalTitle = legalOpen === "terms" ? "Terms of Service" : "Privacy Policy";

  const handleLegalChange = (open: boolean) => {
    if (!open) setLegalOpen(null);
  };

  return (
    <AuthGuard>
      <ReconnectRefetch />
      {!MOCK_IS_CLIENT && (
        <MobileSidebar
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="flex h-screen overflow-hidden bg-slate-50/50">
        {!MOCK_IS_CLIENT && <AppSidebar />}

        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader
            onMenuClick={MOCK_IS_CLIENT ? undefined : () => setMobileMenuOpen(true)}
          />

          {syncing && (
            <div className="relative flex shrink-0 items-center justify-center gap-3 overflow-hidden rounded-b-xl border border-blue-200/60 border-t-0 bg-linear-to-br from-blue-50 via-indigo-50/80 to-sky-50 px-4 py-3.5 text-sm shadow-md shadow-blue-200/30 md:mx-4 md:px-8 md:rounded-b-2xl">
              <div
                className="absolute inset-0 h-full w-1/2 bg-linear-to-r from-transparent via-blue-200/40 to-transparent"
                style={{ animation: "sync-shimmer 2s ease-in-out infinite" }}
              />
              <div className="relative flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 shadow-sm ring-1 ring-blue-200/50">
                  <RefreshCw
                    className="h-4 w-4 animate-spin text-blue-600"
                    aria-hidden
                  />
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-semibold text-blue-900">
                    Syncing your changes
                  </span>
                  <span className="inline-flex gap-0.5 font-medium text-blue-700">
                    <span className="animate-bounce [animation-delay:0ms]">.</span>
                    <span className="animate-bounce [animation-delay:150ms]">.</span>
                    <span className="animate-bounce [animation-delay:300ms]">.</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          <main
            className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto ${MOCK_IS_CLIENT ? "pb-16" : ""} md:pb-0`}
          >
            {children}

            <div className="mt-auto border-t border-slate-200 bg-slate-50/50">
              <AppFooter
                onTermsClick={() => setLegalOpen("terms")}
                onPrivacyClick={() => setLegalOpen("privacy")}
              />
            </div>
          </main>
        </div>
      </div>

      <BottomNav />

      <ResponsiveModal open={!!legalOpen} onOpenChange={handleLegalChange}>
        <ResponsiveModalContent className="md:max-w-2xl">
          <ResponsiveModalHeader>
            <ResponsiveModalTitle>{legalTitle}</ResponsiveModalTitle>
            <ResponsiveModalDescription>Review below.</ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="max-h-[70vh] overflow-y-auto px-4 pb-6 pt-1 md:max-h-[60vh] md:px-0 md:pb-0 md:pt-0 md:pr-2">
            {legalOpen === "terms" ? <TermsContent /> : <PrivacyContent />}
          </div>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </AuthGuard>
  );
}
