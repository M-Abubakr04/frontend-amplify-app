"use client";

import { useBlobImageUrl } from "@/hooks/use-blob-image-url";
import { useExerciseDetail } from "@/hooks/use-workouts";
import { Dumbbell, Info, Play, X } from "lucide-react";
import { useState } from "react";
import { getEmbedUrl } from "@/lib/media-utils";
import type { ExerciseDetailPanelProps } from "@/types/workouts";

export type { ExerciseDetailPanelProps } from "@/types/workouts";

export function ExerciseDetailPanel({ exerciseId, onClose }: ExerciseDetailPanelProps) {
  const { data, isLoading } = useExerciseDetail(exerciseId);
  const exercise = data?.data;
  const [showVideo, setShowVideo] = useState(false);
  const { blobUrl: previewBlobUrl, isLoading: previewLoading } = useBlobImageUrl(
    exercise?.video_source_preview ?? null,
  );

  if (!exerciseId) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="rounded-full bg-slate-50 p-4">
          <Dumbbell className="h-8 w-8 text-slate-300" />
        </div>
        <p className="text-sm text-slate-500">Select an exercise to see details</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <div className="relative">
          <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
          <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!exercise) return null;

  const embedUrl = getEmbedUrl(exercise.video_type, exercise.video_source);
  const variables = exercise.variables ?? [];
  const metaItems = [
    { label: "Body Segment", value: exercise.body_segment?.title },
    { label: "Primary Muscle", value: exercise.muscle?.title },
    { label: "Equipment", value: exercise.equipment?.title },
    { label: "Mechanics", value: exercise.mechanic?.title },
    { label: "Force", value: exercise.force?.title },
  ].filter((m) => m.value);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h3 className="text-sm font-semibold text-slate-900 truncate pr-2">
          {exercise.title}
        </h3>
        <button
          onClick={onClose}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
        {/* Video */}
        {embedUrl && (
          <div className="border-b border-slate-100">
            {previewLoading ? (
              <div className="aspect-video w-full animate-pulse bg-slate-200" />
            ) : previewBlobUrl && !showVideo ? (
              <button
                onClick={() => setShowVideo(true)}
                className="relative block w-full"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- authenticated blob URL */}
                <img
                  src={previewBlobUrl}
                  alt={exercise.title}
                  className="w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-lg">
                    <Play className="h-6 w-6 text-slate-900" />
                  </div>
                </div>
              </button>
            ) : showVideo ? (
              <div className="aspect-video">
                <iframe
                  src={embedUrl}
                  title={exercise.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : null}
          </div>
        )}

        {/* Video source text */}
        {exercise.video_source_text && (
          <div className="border-b border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">{exercise.video_source_text}</p>
          </div>
        )}

        {/* Variables / units */}
        {variables.length > 0 && (
          <div className="border-b border-slate-100 px-5 py-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
              Units of Measure
            </p>
            <div className="flex flex-wrap gap-1.5">
              {variables.map((v) => (
                <span
                  key={v}
                  className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium capitalize text-blue-700 ring-1 ring-inset ring-blue-700/10"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Instructions + Details two-column layout */}
        {(exercise.instructions || metaItems.length > 0) && (
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Instructions */}
              {exercise.instructions && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                    Instructions
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {exercise.instructions}
                  </p>
                </div>
              )}

              {/* Metadata */}
              {metaItems.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                    Details
                  </p>
                  <div className="flex flex-col gap-2">
                    {metaItems.map((item) => (
                      <div
                        key={item.label}
                        className="flex flex-col gap-0.5 rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <span className="text-xs font-medium text-slate-500">
                          {item.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty state when no extra info */}
        {!embedUrl &&
          !exercise.instructions &&
          variables.length === 0 &&
          metaItems.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
              <Info className="h-6 w-6 text-slate-300" />
              <p className="text-sm text-slate-400">No additional details available</p>
            </div>
          )}
      </div>
    </div>
  );
}
