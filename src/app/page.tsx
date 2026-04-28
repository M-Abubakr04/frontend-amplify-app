"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/api-client";

const DEFAULT_SPLASH_DELAY_MS = 1200;

function getSplashDelayMs(): number {
  const v = process.env.NEXT_PUBLIC_SPLASH_DELAY_MS;
  if (v == null || v === "") return DEFAULT_SPLASH_DELAY_MS;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_SPLASH_DELAY_MS;
}

export default function Splash() {
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated()) {
      router.replace("/profile-list");
      return;
    }
    const delay = getSplashDelayMs();
    const id = setTimeout(() => {
      router.replace("/login");
    }, delay);
    return () => clearTimeout(id);
  }, [router]);

  return (
    <div className="relative flex min-h-screen items-center justify-center">
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:32px_32px]"
        aria-hidden
      />
      <div className="relative flex h-[640px] w-[320px] max-w-[90vw] flex-col items-center justify-center">
        <div className="absolute inset-0" />
        <div className="relative h-14 w-56">
          <Image
            src="/logo.svg"
            alt="TrainerMetrics"
            fill
            priority
            className="object-contain"
          />
        </div>
      </div>
    </div>
  );
}
