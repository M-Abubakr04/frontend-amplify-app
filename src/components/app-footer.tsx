"use client";

import type { AppFooterProps } from "@/types/components/app-footer";

export function AppFooter({ onTermsClick, onPrivacyClick }: AppFooterProps) {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/80 px-4 py-4 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-400">
        <span>{new Date().getFullYear()} © TrainerMetrics</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button type="button" onClick={onTermsClick} className="hover:text-slate-600">
            Terms of Service
          </button>
          <span className="text-slate-300">-</span>
          <button
            type="button"
            onClick={onPrivacyClick}
            className="hover:text-slate-600"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </footer>
  );
}
