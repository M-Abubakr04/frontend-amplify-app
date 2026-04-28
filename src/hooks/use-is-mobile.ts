"use client";

import { useEffect, useState } from "react";

const DEFAULT_MOBILE_BREAKPOINT = 768;

function getMobileBreakpoint(): number {
  const v = process.env.NEXT_PUBLIC_MOBILE_BREAKPOINT;
  if (v == null || v === "") return DEFAULT_MOBILE_BREAKPOINT;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MOBILE_BREAKPOINT;
}

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const breakpoint = getMobileBreakpoint();
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = () => setIsMobile(mql.matches);
    mql.addEventListener("change", onChange);
    queueMicrotask(() => setIsMobile(mql.matches));
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}
