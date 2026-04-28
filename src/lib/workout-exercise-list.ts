import type { SectionOrExercise, WorkoutSet } from "@/types/workouts";

/** Reassign exercise numbers — resets after each section */
export function putNumbers(items: SectionOrExercise[]): SectionOrExercise[] {
  let num = 1;
  return items.map((item) => {
    if (item.type === "section") {
      num = 1;
      return item;
    }
    return { ...item, number: num++ };
  });
}

export function makeId(): string {
  return "drag-" + Math.random().toString(36).slice(2, 10);
}

export function defaultSet(metric: boolean): WorkoutSet {
  return {
    reps: 0,
    weight: 0,
    weight_unit: metric ? "kg" : "lbs",
    distance: 0,
    distance_unit: metric ? "km" : "yd",
    time: "00:00:00",
    completed: false,
  };
}

export function avgField(sets: WorkoutSet[], field: keyof WorkoutSet): number {
  if (sets.length === 0) return 0;
  const sum = sets.reduce((acc, s) => acc + (Number(s[field]) || 0), 0);
  return Math.round(sum / sets.length);
}

export function avgTime(sets: WorkoutSet[]): string {
  if (sets.length === 0) return "00:00:00";
  const totalSecs =
    sets.reduce((acc, s) => {
      const parts = (s.time || "00:00:00").split(":").map(Number);
      return acc + (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
    }, 0) / sets.length;
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const sec = Math.round(totalSecs % 60);
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}
