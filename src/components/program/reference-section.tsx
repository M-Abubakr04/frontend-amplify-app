"use client";

import Image from "next/image";
import { useState } from "react";
import { useProfileProgramCategories } from "@/hooks/use-programs";
import {
  ResponsiveModal,
  ResponsiveModalContent,
} from "@/components/ui/responsive-modal";
import { cn } from "@/lib/utils";
import type { ReferenceExerciseDetail, ReferenceSectionProps } from "@/types/programs";
import { Dumbbell, X } from "lucide-react";
import { ReferenceCategorySection } from "@/components/program/reference-category-section";

export function ReferenceSection({ profileId }: ReferenceSectionProps) {
  const [selectedExercise, setSelectedExercise] =
    useState<ReferenceExerciseDetail | null>(null);
  const { data: categoriesData, isLoading } = useProfileProgramCategories(profileId);
  const categories = categoriesData?.data ?? [];

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 lg:p-6">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
            <p className="animate-pulse text-sm font-medium text-slate-500">
              Loading reference data...
            </p>
          </div>
        ) : categories.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 py-24 text-center">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-50 to-indigo-50/50 shadow-inner ring-1 ring-blue-100/50">
              <div className="absolute inset-0 animate-pulse rounded-full bg-blue-400/10 blur-xl" />
              <Dumbbell className="relative h-10 w-10 text-blue-500" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold tracking-tight text-slate-900">
                No reference data
              </h3>
              <p className="max-w-sm text-sm text-slate-500">
                There are currently no reference tables available for this profile.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-12 pb-10">
            {categories.map((cat) => (
              <div key={cat.name} className="relative">
                {/* Category header */}
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-8 items-center rounded-full border border-blue-100/50 bg-blue-50/80 px-4 shadow-sm backdrop-blur-sm">
                    <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                      {cat.name}
                    </span>
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-r from-blue-100 via-slate-100 to-transparent" />
                </div>
                <ReferenceCategorySection
                  profileId={profileId}
                  categoryName={cat.name}
                  onExerciseClick={setSelectedExercise}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exercise Detail Modal */}
      {selectedExercise && (
        <ResponsiveModal
          open={!!selectedExercise}
          onOpenChange={(open) => {
            if (!open) setSelectedExercise(null);
          }}
        >
          <ResponsiveModalContent
            className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-xl"
            showCloseButton={false}
          >
            {/* Clean typographic header */}
            <div className="relative flex shrink-0 items-start justify-between overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-6 py-6">
              <div className="absolute right-0 top-0 -mr-16 -mt-16 h-40 w-40 rounded-full bg-blue-50/50 blur-3xl" />
              <div className="relative z-10">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-100/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-600">
                  <Dumbbell className="h-3 w-3" />
                  Exercise
                </div>
                <h2 className="text-xl font-extrabold leading-snug tracking-tight text-slate-900">
                  {selectedExercise.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                className="relative z-10 ml-4 mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 transition-all hover:bg-slate-50 hover:text-slate-600 hover:shadow md:flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Images */}
              {selectedExercise.images && selectedExercise.images.length > 0 && (
                <div
                  className={cn(
                    "grid gap-2",
                    selectedExercise.images.length === 1
                      ? "grid-cols-1"
                      : "grid-cols-2",
                  )}
                >
                  {selectedExercise.images.map((img, i) => (
                    <div
                      key={i}
                      className="relative overflow-hidden rounded-lg bg-slate-100"
                      style={{ aspectRatio: "4/3" }}
                    >
                      <Image
                        src={img}
                        alt={`Exercise image ${i + 1}`}
                        fill
                        className="object-contain p-1"
                        priority={i === 0}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Target Area & Equipment as flat tags */}
              {((selectedExercise.target_area &&
                selectedExercise.target_area.length > 0) ||
                (selectedExercise.equipment &&
                  selectedExercise.equipment.length > 0)) && (
                <div className="space-y-3">
                  {selectedExercise.target_area &&
                    selectedExercise.target_area.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                          Target Area
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedExercise.target_area.map((area, i) => (
                            <span
                              key={i}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  {selectedExercise.equipment &&
                    selectedExercise.equipment.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                          Equipment
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedExercise.equipment.map((eq, i) => (
                            <span
                              key={i}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600"
                            >
                              {eq}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Definition */}
              {selectedExercise.definition && (
                <div className="border-l-2 border-blue-200 bg-blue-50/40 py-1 pl-4 pr-2">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-blue-500">
                    Definition
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {selectedExercise.definition}
                  </p>
                </div>
              )}

              {/* Tips */}
              {selectedExercise.tips && selectedExercise.tips.length > 0 && (
                <div>
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Tips
                  </p>
                  <ol className="space-y-2">
                    {selectedExercise.tips.map((tip, i) => (
                      <li
                        key={i}
                        className="flex gap-3 text-sm leading-relaxed text-slate-600"
                      >
                        <span className="mt-0.5 shrink-0 text-[10px] font-bold tabular-nums text-blue-300">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {tip}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Steps */}
              {selectedExercise.steps && selectedExercise.steps.length > 0 && (
                <div>
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Steps
                  </p>
                  <ol className="space-y-3">
                    {selectedExercise.steps.map((step, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                          {i + 1}
                        </span>
                        <p className="text-sm leading-relaxed text-slate-600">{step}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 active:bg-blue-800"
              >
                Done
              </button>
            </div>
          </ResponsiveModalContent>
        </ResponsiveModal>
      )}
    </>
  );
}
