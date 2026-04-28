"use client";

import type { SalesPageHeaderProps } from "@/types/sales";

export function SalesPageHeader({ title, description }: SalesPageHeaderProps) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}
