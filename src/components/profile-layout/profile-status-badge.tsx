"use client";

export function ProfileStatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const s = status.toLowerCase();
  const cls =
    s === "active"
      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
      : s === "template"
        ? "bg-violet-50 text-violet-700 ring-1 ring-violet-600/20"
        : s === "archived"
          ? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
          : "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}
