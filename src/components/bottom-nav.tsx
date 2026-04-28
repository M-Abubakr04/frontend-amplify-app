"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Menu,
  X,
  BookOpen,
  Activity,
  FileText,
  Settings,
  type LucideIcon,
} from "lucide-react";

// TODO: Replace with useUser().data?.roles === "client" when backend supports it.
export const MOCK_IS_CLIENT = false;
// TODO: Replace with useUser().data?.profile_id when backend supports it.
const MOCK_CLIENT_PROFILE_ID = 1;

interface NavItem {
  icon: LucideIcon;
  label: string;
  href: string;
}

function buildPrimaryItems(profileId: number): NavItem[] {
  return [
    {
      icon: LayoutDashboard,
      label: "Overview",
      href: `/profile/${profileId}/overview`,
    },
    { icon: Activity, label: "Metrics", href: `/profile/${profileId}/metrics` },
    { icon: BookOpen, label: "Program", href: `/profile/${profileId}/program` },
    // { icon: MessageSquare, label: "Messages", href: "/messaging" },
  ];
}

function buildMoreItems(profileId: number): NavItem[] {
  return [
    { icon: FileText, label: "Files", href: `/profile/${profileId}/files` },
    { icon: Settings, label: "Settings", href: "/account/settings" },
  ];
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/messaging") {
    return pathname.startsWith("/messaging");
  }
  return pathname.startsWith(href);
}

export function BottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  if (!MOCK_IS_CLIENT) return null;

  const primaryItems = buildPrimaryItems(MOCK_CLIENT_PROFILE_ID);
  const moreItems = buildMoreItems(MOCK_CLIENT_PROFILE_ID);

  return (
    <>
      {/* More drawer overlay */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity md:hidden"
          onClick={() => setMoreOpen(false)}
        />
      )}

      {/* More drawer */}
      {moreOpen && (
        <div className="fixed inset-x-0 bottom-16 z-50 mx-3 mb-1 rounded-2xl border border-slate-200 bg-white shadow-2xl md:hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-sm font-semibold text-slate-900">More</span>
            <button
              onClick={() => setMoreOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-3 p-3">
            {moreItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={`flex w-[calc(25%-0.25rem)] flex-col items-center gap-1 rounded-xl px-2 py-3 text-center transition-colors ${
                    active
                      ? "bg-blue-50 text-blue-600"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-[10px] font-medium leading-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom nav bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-lg md:hidden">
        <div className="flex items-center justify-around px-2 py-1">
          {primaryItems.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-2 transition-colors ${
                  active ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <item.icon className={`h-5 w-5 ${active ? "text-blue-600" : ""}`} />
                <span
                  className={`text-[10px] font-medium ${
                    active ? "text-blue-600" : "text-slate-500"
                  }`}
                >
                  {item.label}
                </span>
                {active && (
                  <div className="absolute bottom-0 h-0.5 w-8 rounded-full bg-blue-600" />
                )}
              </Link>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setMoreOpen((o) => !o)}
            className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-2 transition-colors ${
              moreOpen ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Menu className="h-5 w-5" />
            <span
              className={`text-[10px] font-medium ${
                moreOpen ? "text-blue-600" : "text-slate-500"
              }`}
            >
              More
            </span>
          </button>
        </div>

        {/* Safe area for iOS notch */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </>
  );
}
