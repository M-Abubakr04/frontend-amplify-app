import type {
  SectionOrExercise,
  WorkoutDetailData,
  WorkoutExerciseItem,
} from "@/types/workouts";

/**
 * Flatten API workout detail (top-level exercises + sections with nested exercises)
 * into the builder’s `SectionOrExercise[]` list (before `putNumbers`).
 */
export function flatItemsFromWorkoutDetailData(
  data: WorkoutDetailData,
): SectionOrExercise[] {
  const parsed: SectionOrExercise[] = [];

  for (const ex of data.exercises ?? []) {
    parsed.push({
      id: String(ex.id),
      type: "exercise",
      number: 0,
      title: ex.title,
      variables: ex.variables,
      sets: ex.sets,
      note: null,
      hasError: false,
      touched: false,
      errorText: "",
    });
  }

  for (const section of data.sections ?? []) {
    parsed.push({
      id: String(section.id),
      type: "section",
      title: section.title,
      order: section.order,
      hasError: false,
      touched: false,
      errorText: "",
    });
    for (const ex of section.exercises ?? []) {
      parsed.push({
        id: String(ex.id),
        type: "exercise",
        number: 0,
        title: ex.title,
        variables: ex.variables,
        sets: ex.sets,
        note: null,
        hasError: false,
        touched: false,
        errorText: "",
      });
    }
  }

  parsed.sort((a, b) => {
    const orderA =
      a.type === "section" ? a.order : (a as WorkoutExerciseItem).sets ? 0 : 0;
    const orderB =
      b.type === "section" ? b.order : (b as WorkoutExerciseItem).sets ? 0 : 0;
    return orderA - orderB;
  });

  return parsed;
}
