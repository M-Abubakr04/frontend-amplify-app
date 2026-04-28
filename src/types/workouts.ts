import type { LucideIcon } from "lucide-react";
import { Dumbbell, LayoutList } from "lucide-react";

/** Next.js app route props — workout edit (`/workouts/edit/[id]`) */
export interface WorkoutEditPageProps {
  params: Promise<{ id: string }>;
}

// ── Set ─────────────────────────────────────────────────────────────────────────

export type WeightUnit = "kg" | "lbs";
export type DistanceUnit = "km" | "mi" | "ft" | "in" | "yd" | "m";

export interface WorkoutSet {
  id?: number; // server-assigned; present when editing existing sets
  reps: number;
  weight: number;
  weight_unit: WeightUnit;
  distance: number;
  distance_unit: DistanceUnit;
  time: string; // "HH:MM:SS"
  completed?: boolean;
}

// ── Sections & Exercises (flat list items) ──────────────────────────────────────

export interface WorkoutSectionItem {
  id: string;
  type: "section";
  title: string;
  order: number;
  hasError: boolean;
  touched: boolean;
  errorText: string;
}

export interface ExerciseNote {
  id: number | null;
  note_text: string;
}

export interface WorkoutExerciseItem {
  id: string;
  type: "exercise";
  number: number;
  title?: string;
  variables?: string[]; // e.g. ["reps", "weight", "distance", "time"]
  sets?: WorkoutSet[];
  note?: ExerciseNote | null;
  hasError: boolean;
  touched: boolean;
  errorText: string;
}

export type SectionOrExercise = WorkoutSectionItem | WorkoutExerciseItem;

// ── Exercise dropdown & detail ──────────────────────────────────────────────────

export interface ExerciseDropdownItem {
  id: number;
  title: string;
  picture: string | null;
}

export interface ExerciseDetailMetaRef {
  id: number;
  title: string;
}

export interface ExerciseDetail {
  id: number;
  title: string;
  variables: string[];
  instructions: string | null;
  video_type: string | null; // "youtube" | "vimeo"
  video_source: string | null;
  video_source_text: string | null;
  video_source_preview: string | null;
  body_segment: ExerciseDetailMetaRef | null;
  muscle: ExerciseDetailMetaRef | null;
  equipment: ExerciseDetailMetaRef | null;
  mechanic: ExerciseDetailMetaRef | null;
  force: ExerciseDetailMetaRef | null;
}

export interface ExerciseDetailResponse {
  success: boolean;
  data: ExerciseDetail;
}

export interface ExercisesListResponse {
  exercises: ExerciseDropdownItem[];
}

// ── Workout API responses ───────────────────────────────────────────────────────

export interface WorkoutApiSection {
  id: number;
  title: string;
  order: number;
  exercises: WorkoutApiExercise[];
}

export interface WorkoutApiExercise {
  id: number;
  title: string;
  order: number;
  variables: string[];
  sets: WorkoutSet[];
}

export interface WorkoutDetailData {
  id: number;
  title: string;
  time: number | null;
  description: string | null;
  access: string;
  cloner: any;
  completed_date: string | null;
  exercises: WorkoutApiExercise[];
  sections: WorkoutApiSection[];
}

export interface WorkoutDetailResponse {
  success: boolean;
  data: WorkoutDetailData;
}

// ── Submit payload ──────────────────────────────────────────────────────────────

export interface WorkoutSubmitExercise {
  id: number;
  order: number;
  sets: WorkoutSet[];
}

export interface WorkoutSubmitSection {
  id: number | null;
  title: string;
  order: number;
  exercises: WorkoutSubmitExercise[];
}

export interface WorkoutSubmitPayload {
  title: string;
  time: number | null;
  description: string | null;
  access: string;
  cloner_id: number | null;
  completed_date?: string | null;
  exercises: WorkoutSubmitExercise[];
  sections: WorkoutSubmitSection[];
}

// ── Library workout list ─────────────────────────────────────────────────────────

export interface WorkoutListItem {
  id: number;
  title: string;
  program: string | null;
  created_by: string | null;
  created_at: string | null;
  profiles_assigned: number;
  is_editable: boolean;
}

export interface WorkoutsListResponse {
  workouts: WorkoutListItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface WorkoutsListParams {
  search?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  sortBy?: string;
  creator_ids?: number[];
  program_ids?: number[];
}

// ── Notes ────────────────────────────────────────────────────────────────────────

export interface ExerciseNotePayload {
  id?: number | null;
  exercise_id: number;
  note_text: string;
  note_date: string; // "YYYY-MM-DD"
}

// ── Previous exercise (pre-fill sets) ───────────────────────────────────────────

export interface PreviousExerciseResponse {
  success: boolean;
  data: {
    sets: WorkoutSet[];
  } | null;
}

/** Sort fields for the Workouts list page */
export type WorkoutSortField =
  | "title"
  | "program"
  | "created-by"
  | "created-at"
  | "profiles-assigned";

// ─── Workout builder components ───────────────────────────────────────────────

export interface ExerciseDetailPanelProps {
  exerciseId: number | null;
  onClose: () => void;
}

export interface ExerciseSetsTableProps {
  exercise: WorkoutExerciseItem;
  onUpdateSets: (sets: WorkoutSet[]) => void;
}

export const EXERCISE_SETS_WEIGHT_UNITS: WeightUnit[] = ["kg", "lbs"];
export const EXERCISE_SETS_DISTANCE_UNITS: DistanceUnit[] = [
  "km",
  "mi",
  "ft",
  "in",
  "yd",
  "m",
];
export const EXERCISE_SETS_MAX_SETS = 25;

export interface ExerciseListProps {
  items: SectionOrExercise[];
  onItemsChange: (items: SectionOrExercise[]) => void;
  exercisesList: ExerciseDropdownItem[];
  profileId: number | null;
  measurementSystem: string;
  onSelectExercise: (id: number) => void;
  isPaletteDragging: boolean;
  overItemId: string | null;
}

export interface WorkoutFormProps {
  mode: "create" | "edit";
  /** null when editing/creating a library workout (no profile context) */
  profileId: number | null;
  workoutId?: number | null;
  programId?: number | null;
  duplicateId?: number | null;
}

export interface WorkoutFormPaletteItem {
  type: "section" | "exercise";
  label: string;
  Icon: LucideIcon;
  color: string;
  bg: string;
}

export const WORKOUT_FORM_PALETTE_ITEMS: WorkoutFormPaletteItem[] = [
  {
    type: "section",
    label: "Section",
    Icon: LayoutList,
    color: "#d97706",
    bg: "#fffbeb",
  },
  {
    type: "exercise",
    label: "Exercise",
    Icon: Dumbbell,
    color: "#3B82F6",
    bg: "#eff6ff",
  },
];
