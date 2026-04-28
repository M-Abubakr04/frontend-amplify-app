"use client";

import { ProfileDetailLayout } from "@/components/profile-layout/profile-detail-layout";

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileDetailLayout>{children}</ProfileDetailLayout>;
}
