"use client";

import { WorkoutsEditIdPageView } from "@/components/workouts/workouts-edit-id-page-view";
import type { WorkoutEditPageProps } from "@/types/workouts";

export default function EditWorkoutPage(props: WorkoutEditPageProps) {
  return <WorkoutsEditIdPageView {...props} />;
}
