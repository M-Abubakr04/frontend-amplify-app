"use client";

import { AlertCircle } from "lucide-react";

type SalesDataFetchErrorProps = {
  title: string;
  onRetry: () => void;
  /** `panel` = main list area; `compact` = dialogs / nested regions. */
  size?: "panel" | "compact";
};

/** Matches dashboard / tasks panels: centered icon, heading, support line, primary “Try again”. */
export function SalesDataFetchError({
  title,
  onRetry,
  size = "panel",
}: SalesDataFetchErrorProps) {
  const shell =
    size === "compact"
      ? "flex flex-col items-center justify-center gap-4 px-4 py-10 text-center"
      : "flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 py-20 text-center";

  return (
    <div className={shell}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
        <AlertCircle className="h-7 w-7 text-red-500" aria-hidden />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="mx-auto max-w-md text-sm text-slate-500">
          Something went wrong. You can try again.
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
      >
        Try again
      </button>
    </div>
  );
}
