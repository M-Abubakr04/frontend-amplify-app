"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useOnlineStatus } from "@/lib/online-status";
import { clearAllOnLogout } from "@/lib/logout";
import {
  UserCircle,
  Users,
  UsersRound,
  LogOut,
  LayoutDashboard,
  CheckSquare,
  Calendar,
  BookOpen,
  Dumbbell,
  Activity,
  BarChart2,
  ClipboardList,
  PanelLeftClose,
  PanelLeft,
  X,
  Loader2,
  TrendingUp,
  UserPlus,
  Target,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Building2,
  Settings,
  CreditCard,
  FolderSync,
  CalendarDays,
} from "lucide-react";

import type {
  AppSidebarProps,
  AppSidebarSection,
} from "@/types/components/app-sidebar";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { useFlaggedMessages, useThreadsList } from "@/hooks/use-messaging";
import { useUser } from "@/hooks/use-user";
import { canAccessFeature } from "@/helpers/feature-permissions";
import { useProfilesList } from "@/hooks/use-profiles-list";

export function AppSidebar({ className, isMobile, onClose }: AppSidebarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { online, syncing } = useOnlineStatus();
  const [mounted, setMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { data: flagsData, isLoading: flagsLoading } = useFlaggedMessages("pending");
  const { data: profilesListData } = useProfilesList({
    page: 1,
    perPage: 10,
    status: null,
    tab: "all",
  });
  const pendingFlagCount = flagsData?.data?.flags?.length ?? 0;
  const { data: threadsData, isLoading: threadsLoading } = useThreadsList();
  const attentionCount =
    threadsData?.data.threads?.reduce((sum, t) => sum + (t.unread_count ?? 0), 0) ?? 0;
  const [tooltip, setTooltip] = useState<{
    label: string;
    y: number;
    x: number;
  } | null>(null);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTooltip = (e: React.MouseEvent<HTMLElement>, label: string) => {
    if (!isCollapsed) return;
    if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ label, y: rect.top + rect.height / 2, x: rect.right });
  };

  const hideTooltip = () => {
    tooltipTimer.current = setTimeout(() => setTooltip(null), 80);
  };

  const handleLogout = async () => {
    await clearAllOnLogout();
    queryClient.clear();
    router.replace("/");
    onClose?.();
  };

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const pathname = usePathname();
  const accountId = useAccountId();
  const { data: crmListData } = useCrmList(accountId);
  const { data: userData } = useUser();
  const userRole = userData?.data?.roles;
  const salesModuleEnabled = useMemo(
    () => (crmListData?.list ?? []).some((c) => c.is_sales_module_enabled === true),
    [crmListData?.list],
  );
  const profileId = useMemo(
    () => profilesListData?.data.profiles[0].profile_id,
    [profilesListData?.data],
  );

  const sections = useMemo(() => {
    const clientSection =
      userRole === "client"
        ? {
            title: "My Profile",
            items: [
              {
                icon: UserCircle,
                label: "My Profile",
                href: `/profile/${profileId}/overview`,
              },
            ],
          }
        : null;
    const salesSection = salesModuleEnabled
      ? {
          title: "Sales",
          items: [
            { icon: TrendingUp, label: "Forecast", href: "/sales/forecast" },
            { icon: UserPlus, label: "Leads", href: "/sales/leads" },
            { icon: Target, label: "Opportunities", href: "/sales/opportunities" },
            { icon: CalendarClock, label: "Session", href: "/sales/session" },
          ],
        }
      : null;

    const core: AppSidebarSection[] = [
      {
        title: "Dashboard",
        items: [
          { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard/main" },
          { icon: CheckSquare, label: "Tasks", href: "/dashboard/tasks" },
          { icon: Calendar, label: "Calendar", href: "/dashboard/calendar" },
          { icon: MessageSquare, label: "Messages", href: "/messaging" },
        ].filter(() => canAccessFeature(userRole, "dashboard.all_pages")),
      },
      {
        title: "Organization",
        items: [
          { icon: Users, label: "Profile", href: "/profile-list" },
          { icon: UserCircle, label: "Users", href: "/users" },
          { icon: UsersRound, label: "Groups", href: "/groups" },
          // { icon: MessageSquare, label: "Messages", href: "/messaging" },
        ].filter((item) => {
          if (item.href === "/profile-list") {
            return canAccessFeature(userRole, "organization.profiles");
          }
          if (item.href === "/users") {
            return canAccessFeature(userRole, "organization.users");
          }
          if (item.href === "/groups") {
            return canAccessFeature(userRole, "organization.groups");
          }
          return true;
        }),
      },
    ].filter((section) => section.items.length > 0);

    const tail: AppSidebarSection[] = [
      {
        title: "Library",
        items: [
          { icon: BookOpen, label: "Program", href: "/programs" },
          { icon: Dumbbell, label: "Workouts", href: "/workouts" },
          { icon: Activity, label: "Exercises", href: "/exercises" },
          { icon: ClipboardList, label: "Forms", href: "/forms" },
        ].filter((item) => {
          if (item.href === "/programs") {
            return canAccessFeature(userRole, "library.programs");
          }
          if (item.href === "/workouts") {
            return canAccessFeature(userRole, "library.workouts");
          }
          if (item.href === "/exercises") {
            return canAccessFeature(userRole, "library.exercises");
          }
          if (item.href === "/forms") {
            return canAccessFeature(userRole, "library.forms");
          }
          return true;
        }),
      },
      {
        title: "Analytics",
        items: [
          { icon: BarChart2, label: "Reports", href: "/analytics/reports-list" },
        ].filter(() => canAccessFeature(userRole, "analytics.all_reports")),
      },
    ].filter((section) => section.items.length > 0);

    return [
      ...core,
      ...(salesSection ? [salesSection] : []),
      ...tail,
      ...(clientSection ? [clientSection] : []),
    ];
  }, [salesModuleEnabled, userRole, profileId]);

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);

  const isItemActive = (href: string) =>
    href === "/profile-list"
      ? pathname === "/profile-list" ||
        pathname.startsWith("/profile/") ||
        pathname.startsWith("/profile-list/")
      : href === "/analytics/reports-list"
        ? pathname.startsWith("/analytics/")
        : href === "/programs"
          ? pathname.startsWith("/programs") || pathname.startsWith("/library/programs")
          : href.startsWith("/sales/")
            ? pathname === href || pathname.startsWith(`${href}/`)
            : href !== "#" && pathname.startsWith(href);

  // Manual overrides for section open/close state. Absence = use defaults.
  const [sectionOverrides, setSectionOverrides] = useState<Record<string, boolean>>({});

  const isSectionOpen = (title: string) => {
    if (sectionOverrides[title] === false) {
      const section = sections.find((s) => s.title === title);
      if (section?.items.some((i) => isItemActive(i.href))) return true;
      return false;
    }
    return true;
  };

  const toggleSection = (title: string) =>
    setSectionOverrides((prev) => {
      const section = sections.find((s) => s.title === title);
      const hasActiveItem = section?.items.some((i) => isItemActive(i.href)) ?? false;
      // Don't allow collapsing a section that contains the active route
      if (hasActiveItem) return prev;
      const currentlyOpen = prev[title] !== false;
      return { ...prev, [title]: !currentlyOpen };
    });

  return (
    <>
      <aside
        className={
          className ||
          `hidden h-full shrink-0 flex-col border-r border-slate-200 bg-slate-100 text-slate-600 transition-all duration-300 md:flex ${
            isCollapsed ? "w-17.5" : "w-60"
          }`
        }
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-4">
          {(!isCollapsed || isMobile) && (
            <div className="relative h-8 w-32">
              <Image
                src="/logo.svg"
                alt="TrainerMetrics"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          )}
          {isMobile ? (
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={toggleSidebar}
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-900 ${
                isCollapsed ? "mx-auto" : ""
              }`}
              title={isCollapsed ? "Expand" : "Collapse"}
            >
              {isCollapsed ? (
                <PanelLeft className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Divider */}
        <div className="mx-3 h-px bg-slate-200" />

        {/* Navigation */}
        <div
          className={`flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 py-4 scrollbar-hide ${isCollapsed && !isMobile ? "gap-1" : "gap-5"}`}
        >
          {sections.map((section) => {
            const railMode = isCollapsed && !isMobile;
            const isOpen = railMode ? true : isSectionOpen(section.title);
            const hasActiveItem = section.items.some((i) => isItemActive(i.href));
            return (
              <div key={section.title} className="space-y-0.5">
                {railMode ? (
                  <div className="h-0 overflow-hidden opacity-0" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.title)}
                    disabled={hasActiveItem}
                    className="flex w-full items-center justify-between rounded-md px-2 pb-1 pt-0.5 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500 transition-colors hover:text-slate-700 disabled:cursor-default"
                  >
                    <span>{section.title}</span>
                    {!hasActiveItem &&
                      (isOpen ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      ))}
                  </button>
                )}
                {isOpen && (
                  <nav className="flex flex-col gap-0.5">
                    {section.items.map((item) => {
                      const isActive = isItemActive(item.href);
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={isMobile ? onClose : undefined}
                          onMouseEnter={(e) => showTooltip(e, item.label)}
                          onMouseLeave={hideTooltip}
                          className={`group relative flex items-center rounded-lg text-sm font-medium transition-all duration-150 ${
                            isActive
                              ? "bg-white text-slate-900 shadow-sm"
                              : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                          } ${railMode ? "justify-center p-2.5" : "gap-3 px-3 py-2"}`}
                        >
                          {/* Active left indicator */}
                          {isActive && !isCollapsed && (
                            <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-blue-600" />
                          )}

                          <item.icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? "text-blue-600"
                                : "text-slate-500 group-hover:text-slate-700"
                            }`}
                          />
                          <span
                            className={`whitespace-nowrap transition-all duration-300 inline-flex items-center gap-1 ${
                              railMode
                                ? "w-0 overflow-hidden opacity-0"
                                : "w-auto opacity-100"
                            }`}
                          >
                            {item.label}{" "}
                            {!flagsLoading &&
                            !threadsLoading &&
                            item.label === "Messages" &&
                            pendingFlagCount + attentionCount > 0 ? (
                              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                                {pendingFlagCount + attentionCount}
                              </span>
                            ) : null}
                          </span>

                          {/* Collapsed active indicator */}
                          {railMode && isActive && (
                            <span className="absolute right-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-l-full bg-blue-600" />
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-3 pb-3">
          <div className="mb-2 h-px bg-slate-200" />

          {isCollapsed && !isMobile ? (
            /* Collapsed footer: just logout icon centered */
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleLogout}
                onMouseEnter={(e) => showTooltip(e, "Logout")}
                onMouseLeave={hideTooltip}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            /* Expanded footer: status + logout */
            <div className="flex items-center justify-between">
              {/* Status */}
              <div className="flex items-center gap-2">
                {mounted ? (
                  <>
                    {syncing ? (
                      <Loader2 className="h-3 w-3 animate-spin text-amber-500" />
                    ) : (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          online
                            ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]"
                            : "bg-slate-400"
                        }`}
                      />
                    )}
                    <span className="text-[10px] font-medium text-slate-500">
                      {syncing ? "Syncing…" : online ? "Online" : "Offline"}
                    </span>
                  </>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                )}
              </div>

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-all hover:bg-white/70 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Tooltip portal */}
      {tooltip &&
        mounted &&
        createPortal(
          <div
            className="pointer-events-none fixed z-9999 flex -translate-y-1/2 items-center"
            style={{ top: tooltip.y, left: tooltip.x + 10 }}
          >
            <div className="h-0 w-0 shrink-0 border-y-[5px] border-r-[6px] border-y-transparent border-r-slate-800" />
            <div className="rounded-lg bg-slate-800 px-2.5 py-1.5 shadow-lg ring-1 ring-white/10">
              <span className="whitespace-nowrap text-xs font-medium text-white">
                {tooltip.label}
              </span>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
