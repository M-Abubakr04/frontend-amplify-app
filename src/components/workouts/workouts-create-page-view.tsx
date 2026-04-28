"use client";

import { WorkoutForm } from "@/components/workouts/workout-form";
import { useSearchParams } from "next/navigation";

export function WorkoutsCreatePageView() {
  const searchParams = useSearchParams();
  const from = Number(searchParams.get("from"));
  return <WorkoutForm mode="create" profileId={null} duplicateId={from ?? null} />;
}
