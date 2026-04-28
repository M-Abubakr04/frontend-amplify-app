"use client";

import {
  Bell,
  LogOut,
  Settings,
  User,
  CreditCard,
  Link2,
  Menu,
  Users,
  Contact,
  CalendarDays,
  FolderSync,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/hooks/use-user";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { clearAllOnLogout } from "@/lib/logout";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppHeaderProps } from "@/types/components/app-header";
import { profileDisplayInitials } from "@/helpers/profile-display";
import { ProfileImage } from "./profile-image";
import { useOnlineStatus } from "@/lib/online-status";

const CRM_LINKS = [
  {
    href: "/account/crm/connect",
    icon: FolderSync,
    label: "Connect",
    adminOnly: false,
  },
  { href: "/account/crm/group", icon: Users, label: "Group", adminOnly: true },
  { href: "/account/crm/user", icon: User, label: "User", adminOnly: true },
  { href: "/account/crm/profile", icon: Contact, label: "Profile", adminOnly: true },
  { href: "/account/crm/event", icon: CalendarDays, label: "Event", adminOnly: true },
];

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  const { data: userData } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const user = userData?.data;
  const accountId = useAccountId();
  const { data: crmData } = useCrmList(accountId);
  const enabledCrm = crmData?.list?.find((c) => c.is_enabled);
  const isOnAccountPage = pathname.startsWith("/account/");

  const displayName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "—";

  const roleLabel = user?.roles
    ? user.roles.charAt(0).toUpperCase() + user.roles.slice(1).toLowerCase()
    : user?.title || "";

  const handleLogout = async () => {
    await clearAllOnLogout();
    queryClient.clear();
    router.replace("/");
  };

  const showCrmSubItems = user?.roles !== "staff" && user?.roles !== "supervisor";
  const isAdmin = user?.roles === "admin";

  const activeItemClass = "bg-blue-50 text-blue-700 [&_svg]:!text-blue-600";

  const navActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/") ? activeItemClass : "";

  const visibleCrmLinks = CRM_LINKS.filter((l) => !l.adminOnly || showCrmSubItems);
  const { pic } = useOnlineStatus();

  return (
    <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center border-b border-slate-200/60 bg-white/80 px-1 backdrop-blur-md md:px-8">
      <div className="flex w-full items-center justify-between">
        {/* Left Section: Mobile Menu & Logo */}
        <div className="flex items-center gap-2">
          {onMenuClick && (
            <button
              onClick={onMenuClick}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <Link
            href="/login"
            className="relative h-8 w-28 md:hidden"
            aria-label="TrainerMetrics home"
          >
            <Image
              src="/logo.svg"
              alt="TrainerMetrics"
              fill
              className="object-contain object-left"
              priority
            />
          </Link>
        </div>

        {/* Right Section: Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 border-l border-slate-200 pl-3 ml-2">
            <button className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
              <Bell className="h-5 w-5" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
            </button>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`ml-2 flex items-center gap-2.5 rounded-2xl border p-1.5 pr-3 transition-all hover:border-slate-300 hover:shadow-sm ${
                  isOnAccountPage
                    ? "border-blue-200 bg-blue-50/50 ring-1 ring-blue-200/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                {/* Avatar */}
                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                  <ProfileImage
                    src={`${userData?.data.pic}?r=${pic}`}
                    alt=""
                    fill
                    className="object-cover"
                    fallback={
                      <span className="flex h-full w-full items-center justify-center text-sm font-medium text-slate-600">
                        {profileDisplayInitials(
                          userData?.data.firstName,
                          userData?.data.lastName,
                        )}
                      </span>
                    }
                  />
                </div>

                {/* Text */}
                <div className="flex max-w-30 flex-col items-start text-left sm:max-w-40">
                  <span className="w-full truncate text-xs font-bold text-slate-900">
                    {displayName}
                  </span>
                  {roleLabel && (
                    <span className="w-full truncate text-[10px] font-medium text-slate-500">
                      {roleLabel}
                    </span>
                  )}
                </div>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="pb-2">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {displayName}
                </p>
                {roleLabel && (
                  <p className="text-xs font-normal text-slate-500">{roleLabel}</p>
                )}
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem asChild className={navActive("/account/info")}>
                <Link
                  href="/account/info"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <User className="h-4 w-4" />
                  Account Info
                </Link>
              </DropdownMenuItem>

              {isAdmin && (
                <>
                  <DropdownMenuItem asChild className={navActive("/account/settings")}>
                    <Link
                      href="/account/settings"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="h-4 w-4" />
                      Account Settings
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild className={navActive("/account/billing")}>
                    <Link
                      href="/account/billing"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="h-4 w-4" />
                      Billing
                    </Link>
                  </DropdownMenuItem>

                  {enabledCrm && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="py-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          <Link2 className="h-3.5 w-3.5" />
                          GMS
                        </div>
                      </DropdownMenuLabel>
                      {visibleCrmLinks.map((item) => (
                        <DropdownMenuItem
                          key={item.href}
                          asChild
                          className={navActive(item.href)}
                        >
                          <Link
                            href={item.href}
                            className="flex items-center gap-2 cursor-pointer pl-6"
                          >
                            <item.icon className="h-4 w-4" />
                            {item.label}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                </>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                onClick={handleLogout}
                className="flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
