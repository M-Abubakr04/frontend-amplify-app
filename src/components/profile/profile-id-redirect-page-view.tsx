"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

/** Redirect /profile/:id to /profile/:id/overview */
export function ProfileIdPageView() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;

  useEffect(() => {
    if (id) {
      router.replace(`/profile/${id}/overview`);
    }
  }, [id, router]);

  return (
    <div className="flex min-h-[200px] items-center justify-center px-4 text-slate-500">
      Redirecting…
    </div>
  );
}
