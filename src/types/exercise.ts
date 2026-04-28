import { z } from "zod";

export interface FilterField {
  id: number;
  label: string;
}
export const FILTER_FIELDS: FilterField[] = [
  { id: 0, label: "All" },
  { id: 1, label: "Body Segment" },
  { id: 2, label: "Primary Muscle(s)" },
  { id: 3, label: "Equipment" },
  { id: 4, label: "Mechanics" },
  { id: 5, label: "Force" },
  { id: 6, label: "Units of Measure" },
];
export const COLUMN_OPTIONS = [
  { key: "body_segments", label: "Body Segment" },
  { key: "muscles", label: "Primary Muscle(s)" },
  { key: "equipment", label: "Equipment" },
  { key: "mechanics", label: "Mechanics" },
  { key: "forces", label: "Force" },
] as const;

export type ColumnKey = (typeof COLUMN_OPTIONS)[number]["key"];
export interface ExerciseField {
  id: number;
  title: string;
}

export interface Exercise {
  id: number;
  title: string;
  body_segment: ExerciseField | null;
  equipment: ExerciseField | null;
  force: ExerciseField | null;
  mechanic: ExerciseField | null;
  muscle: ExerciseField | null;
  is_editable: boolean;
  variables: string[];
  video_source: string;
  video_source_preview: string;
  video_source_preview_url: string;
  video_type: string;
}

export interface ExercisesResponse {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  exercises: Exercise[];
}
export const COLUMN_API_PARAM: Record<ColumnKey, string> = {
  body_segments: "body_segment_id",
  muscles: "muscle_id",
  equipment: "equipment_id",
  mechanics: "mechanic_id",
  forces: "force_id",
};
export interface UseExercisesParams {
  search?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  sortBy?: string;
  columnFilter?: ColumnKey | null;
  columnValue?: number | null;
}

export interface DictionaryItem {
  id: number;
  title: string;
}

export interface DictionaryResponse {
  body_segments?: DictionaryItem[];
  equipment?: DictionaryItem[];
  forces?: DictionaryItem[];
  mechanics?: DictionaryItem[];
  muscles?: DictionaryItem[];
}

export interface UseDictionaryParams {
  body_segments?: boolean;
  equipment?: boolean;
  forces?: boolean;
  mechanics?: boolean;
  muscles?: boolean;
}
export type AccessType = "myself" | "share" | "share_groups";

export interface UnitOption {
  label: string;
  id: string;
}

export interface CreateExercisePayload {
  title: string;
  body_segment_id?: number;
  equipment_id?: number;
  force_id?: number;
  mechanic_id?: number;
  muscle_id?: number;
  is_video_share: boolean;
  access: AccessType;
  variables: string[];
  video_source?: string;
  video_source_text?: string;
  file_id?: number;
  video_type?: "youtube" | "vimeo";
  instructions?: string;
}
export interface ExerciseDetail {
  id: number;
  title: string;
  instructions: string;
  access: AccessType;
  video_type: "" | "youtube" | "vimeo";
  video_source: string;
  video_source_text: string | null;
  video_source_preview: string | null;
  is_video_share: number;
  body_segment: DictionaryItem | null;
  equipment: DictionaryItem | null;
  force: DictionaryItem | null;
  mechanic: DictionaryItem | null;
  muscle: DictionaryItem | null;
  variables: string[];
}
export interface ExerciseDetailResponse {
  data: ExerciseDetail;
}
export interface UpdateExercisePayload {
  title: string;
  body_segment_id?: number;
  equipment_id?: number;
  force_id?: number;
  mechanic_id?: number;
  muscle_id?: number;
  is_video_share?: boolean;
  access: string;
  variables: string[];
  video_source?: string;
  video_source_text?: string;
  file_id?: number;
  video_type?: string;
  instructions?: string;
}

// ─── Exercise form (create / edit) ───────────────────────────────────────────

export const EXERCISE_FORM_TITLE_MAX = 100;

export const EXERCISE_FORM_UNIT_OPTIONS: UnitOption[] = [
  { label: "Reps", id: "reps" },
  { label: "Weight", id: "weight" },
  { label: "Distance", id: "distance" },
  { label: "Time", id: "time" },
];

export const EXERCISE_FORM_ACCESS_OPTIONS: { value: AccessType; label: string }[] = [
  { value: "myself", label: "Myself" },
  { value: "share", label: "Shared with All Users" },
  { value: "share_groups", label: "Shared with Group" },
];

export const exerciseFormSchema = z
  .object({
    title: z.string().min(1, "Exercise name is required"),
    videoPlatform: z.enum(["", "youtube", "vimeo"]).optional(),
    videoUrl: z.string().optional(),
    selectedUnits: z
      .array(z.object({ label: z.string(), id: z.string() }))
      .min(1, "At least one unit of measure is required"),
  })
  .superRefine((data, ctx) => {
    if (data.videoPlatform && !data.videoUrl?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["videoUrl"],
        message: "Video URL is required when a platform is selected",
      });
    }
  });

export type ExerciseFormFieldErrors = Partial<Record<"title" | "videoUrl", string>>;

export interface ExerciseFormSelectFieldProps {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  options: { id: number; title: string }[];
  placeholder: string;
}

export interface ExerciseFormProps {
  mode: "create" | "edit";
  initialData?: ExerciseDetail;
  onSubmit: (
    payload: CreateExercisePayload,
    screenshotFile: File | null,
  ) => Promise<void>;
  isSubmitting?: boolean;
  /** When provided, replaces router.push("/exercises") on back/cancel — use for modal context */
  onCancel?: () => void;
  duplicateId?: number | null;
}
