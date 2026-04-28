"use client";

import { useParams, useSearchParams } from "next/navigation";
import { WorkoutForm } from "@/components/workouts/workout-form";

export function ProfileIdWorkoutsCreatePageView() {
  const params = useParams();
  const profileId = Number(params?.id);
  const searchParams = useSearchParams();
  const from = Number(searchParams.get("from"));

  if (!profileId || isNaN(profileId)) return null;

  return <WorkoutForm mode="create" profileId={profileId} duplicateId={from ?? null} />;
}
