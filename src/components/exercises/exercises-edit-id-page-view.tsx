"use client";

import { useParams, useRouter } from "next/navigation";
import { useExercise, useUpdateExercise, useUploadFile } from "@/hooks/use-exercises";
import { ExerciseForm } from "@/components/exercises/ExerciseForm";
import { AlertCircle } from "lucide-react";

export function ExercisesEditIdPageView() {
  const router = useRouter();
  const params = useParams();
  const exerciseId = Number(params.id);
  const updateExercise = useUpdateExercise(exerciseId);
  const uploadFile = useUploadFile();
  const { data, isLoading, isError, refetch } = useExercise(exerciseId);

  const submitExercise = async (data: any, screenshotFile: File | null) => {
    let fileId: number | undefined;
    if (screenshotFile) {
      const uploadRes = (await uploadFile.mutateAsync(screenshotFile)) as {
        data: { id: number };
      };
      fileId = uploadRes.data.id;
      console.log("hello????", uploadRes);
    }
    const payload = {
      ...data,
      file_id: fileId,
    };
    await updateExercise.mutateAsync(payload);

    router.push("/exercises");
  };
  if (isLoading)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
        <p className="animate-pulse text-sm font-medium text-slate-500">
          Loading exercise...
        </p>
      </div>
    );
  if (isError || !data)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
        <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">
            Unable to load exercise
          </h3>
          <p className="mx-auto max-w-xs text-sm text-slate-500">
            We couldn&apos;t find this exercise. Please check your internet connection.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Try Again
        </button>
        <button
          onClick={() => router.push("/exercises")}
          className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Back to exercises
        </button>
      </div>
    );

  return (
    <>
      <ExerciseForm
        mode="edit"
        isSubmitting={updateExercise.isPending || uploadFile.isPending}
        onSubmit={submitExercise}
        initialData={data}
      />
    </>
  );
}
