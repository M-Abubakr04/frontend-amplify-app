"use client";

import { AppShellLayout } from "@/components/app-shell/app-shell-layout";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShellLayout>{children}</AppShellLayout>;
}
