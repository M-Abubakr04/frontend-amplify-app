"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { useSalesModuleEnabled } from "@/hooks/use-sales-module";

export default function SalesLayout({ children }: { children: ReactNode }) {
  const { enabled, isLoading } = useSalesModuleEnabled();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <Loader2 className="h-9 w-9 animate-spin text-blue-500" aria-label="Loading" />
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Sales</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-500">
          Leads, opportunities, sessions, and forecasts here come from your GMS when the
          sales add-on is turned on. Ask an admin to enable it on your integration, or
          open account settings to review GMS connections.
        </p>
        <Link
          href="/account/settings"
          className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
        >
          Account settings
        </Link>
      </div>
    );
  }

  return <div className="px-4 pt-8 pb-12 md:px-8 lg:px-10">{children}</div>;
}
