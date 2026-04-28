"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCreateExercise, useExercise, useUploadFile } from "@/hooks/use-exercises";
import { ExerciseForm } from "@/components/exercises/ExerciseForm";

export function ExercisesCreatePageView() {
  const router = useRouter();
  const createExercise = useCreateExercise();
  const uploadFile = useUploadFile();
  const searchParams = useSearchParams();
  const from = Number(searchParams.get("from"));
  const { data, isLoading } = useExercise(from);
  const submitExercise = async (data: any, screenshotFile: File | null) => {
    let fileId: number | undefined;

    if (screenshotFile) {
      const uploadRes = (await uploadFile.mutateAsync(screenshotFile)) as {
        data: { id: number };
      };
      fileId = uploadRes.data.id;
    }
    const payload = {
      ...data,
      file_id: fileId ?? undefined,
    };

    await createExercise.mutateAsync(payload);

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

  return (
    <>
      <ExerciseForm
        mode="create"
        isSubmitting={createExercise.isPending || uploadFile.isPending}
        onSubmit={submitExercise}
        duplicateId={from ?? null}
        initialData={data}
      />
    </>
  );
}
