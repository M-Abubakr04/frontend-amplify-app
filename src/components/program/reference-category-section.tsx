"use client";

import { useProfileProgramReference } from "@/hooks/use-programs";
import type { ReferenceCategorySectionProps } from "@/types/programs";
import { Loader2 } from "lucide-react";
import { ReferenceTable } from "@/components/program/reference-table";

export function ReferenceCategorySection({
  profileId,
  categoryName,
  onExerciseClick,
}: ReferenceCategorySectionProps) {
  const { data: referenceData, isLoading } = useProfileProgramReference(
    profileId,
    categoryName,
  );
  const items = referenceData?.data ?? [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-8">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  const gridColsClass =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
        ? "grid-cols-1 lg:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={`grid gap-4 ${gridColsClass}`}>
      {items.map((item, idx) => (
        <ReferenceTable key={idx} item={item} onExerciseClick={onExerciseClick} />
      ))}
    </div>
  );
}
