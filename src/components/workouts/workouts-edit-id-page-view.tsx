"use client";

import { use } from "react";
import { WorkoutForm } from "@/components/workouts/workout-form";
import type { WorkoutEditPageProps } from "@/types/workouts";

export function WorkoutsEditIdPageView({ params }: WorkoutEditPageProps) {
  const { id } = use(params);
  const workoutId = Number(id);

  return <WorkoutForm mode="edit" profileId={null} workoutId={workoutId} />;
}
