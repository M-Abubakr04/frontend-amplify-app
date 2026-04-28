"use client";

import { useParams } from "next/navigation";
import { WorkoutForm } from "@/components/workouts/workout-form";

export function ProfileIdWorkoutsWorkoutIdProgramProgramIdEditPageView() {
  const params = useParams();
  const profileId = Number(params?.id);
  const workoutId = Number(params?.workoutId);
  const programId = Number(params?.programId);

  if (
    !profileId ||
    isNaN(profileId) ||
    !workoutId ||
    isNaN(workoutId) ||
    !programId ||
    isNaN(programId)
  )
    return null;

  return (
    <WorkoutForm
      mode="edit"
      profileId={profileId}
      workoutId={workoutId}
      programId={programId}
    />
  );
}
