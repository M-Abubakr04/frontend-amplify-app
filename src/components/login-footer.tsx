"use client";

import Link from "next/link";

export function LoginFooter() {
  return (
    <footer className="mt-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 pb-4 text-xs text-slate-400 md:justify-center">
      <Link
        href="https://www.trainermetrics.com/privacy-policy"
        target="_blank"
        rel="noreferrer"
        className="hover:text-slate-600"
      >
        Privacy Policy
      </Link>
      <Link
        href="https://www.trainermetrics.com/terms-of-service"
        target="_blank"
        rel="noreferrer"
        className="hover:text-slate-600"
      >
        Terms of Service
      </Link>
      <Link
        href="https://trainermetrics.zendesk.com/hc/en-us"
        target="_blank"
        rel="noreferrer"
        className="hover:text-slate-600"
      >
        Contact
      </Link>
      <span className="text-slate-300">·</span>
      <span>Version 1.0</span>
    </footer>
  );
}
