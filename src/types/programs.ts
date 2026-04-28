import type React from "react";

export interface ProgramWorkoutRef {
  id: number;
  title: string;
  is_editable: boolean;
}

export interface ProgramRef {
  id: number;
  title: string;
}

export interface ProgramUserRef {
  id: number;
  first_name: string;
  last_name: string;
}

export interface ProfileProgramItem {
  id: number;
  workout: ProgramWorkoutRef | null;
  program: ProgramRef | null;
  is_completed: boolean;
  assigned_date: string | null;
  completed_by: ProgramUserRef | null;
  completed_at: string | null;
  is_cloned: boolean;
  created_by: string | null;
}

/** Flat response — no data wrapper */
export interface ProfileProgramsListResponse {
  programs: ProfileProgramItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ProgramTreeWorkout {
  id: number;
  title: string;
  program: string | null;
  profiles_assigned: number;
  created_at: string;
  created_by: string;
  is_editable: boolean;
  is_attached: boolean;
}

export interface ProgramTreeItem {
  id: number | null;
  title: string;
  workouts: ProgramTreeWorkout[];
}

export interface ProgramsTreeResponse {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  programs: ProgramTreeItem[];
}

export interface AccountWorkout {
  id: number;
  title: string;
  program: string | null;
  profiles_assigned: number;
  created_at: string;
  created_by: string;
  is_editable: boolean;
}

export interface AccountWorkoutsResponse {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  workouts: AccountWorkout[];
}

export interface AddProgramsPayload {
  is_unattach_enabled: boolean;
  programs: Array<{
    id: number | null;
    title: string;
    checked: boolean;
    workouts: Array<{ id: number }>;
  }>;
}

export interface ReferenceExerciseDetail {
  title: string;
  name: string;
  images: string[];
  target_area: string[];
  equipment: string[];
  definition: string;
  tips: string[];
  steps: string[];
}

export interface ReferenceTableCol {
  title: string;
  values: Array<string | number | null | ReferenceExerciseDetail>;
}

export interface ReferenceTableItem {
  title: string;
  cols: ReferenceTableCol[];
}

export interface ProfileProgramReferenceResponse {
  data: ReferenceTableItem[];
}

export interface ProfileProgramCategoriesResponse {
  data: Array<{ name: string }>;
}

export interface ProfileProgramsListParams {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  sortBy?: "asc" | "desc";
  category?: string | null;
}

// ── Account programs library list ─────────────────────────────────────────────

export interface ProgramListItem {
  id: number;
  title: string;
  workouts_assigned: number;
  created_by: string | null;
  created_at: string | null;
  profiles_assigned: number;
  is_editable: boolean;
}

export interface ProgramsListResponse {
  programs: ProgramListItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ProgramsListParams {
  search?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  sortBy?: string;
  creator_ids?: number[];
}

// ── Program detail & form ──────────────────────────────────────────────────────

export interface ProgramMetric {
  id?: number;
  metric_id: number;
  metric: string;
  pseudonym: string;
}

export interface AccountMetricsResponse {
  data: ProgramMetric[];
}

export interface ProgramDetailWorkout {
  id: number;
  title: string;
}

export interface ProgramDetail {
  id: number;
  title: string;
  duration: number;
  access: string;
  visibility: string;
  future_days_limit: number | null;
  description: string;
  primary_metrics: ProgramMetric[];
  workouts: ProgramDetailWorkout[];
}

export interface ProgramDetailResponse {
  data: ProgramDetail;
}

export interface CreateProgramPayload {
  title: string;
  duration: number;
  access: string;
  visibility: string;
  future_days_limit: number | null;
  description: string;
  primary_metric_ids: number[];
  workouts: number[];
}

// ── Program page sub-component props ────────────────────────────────────────

export interface StatusBadgeProps {
  completed: boolean;
}

export interface DateCellProps {
  item: ProfileProgramItem;
  editingDateId: number | null;
  onEditDate: (id: number) => void;
  onSaveDate: (programId: number, dateValue: string) => void;
  isSavingDate: boolean;
}

export interface AddProgramModalProps {
  open: boolean;
  onClose: () => void;
  profileId: number | null;
}

export interface AddWorkoutModalProps {
  open: boolean;
  onClose: () => void;
  profileId: number | null;
}

export interface ReferenceSectionProps {
  profileId: number | null;
}

export interface ReferenceCategorySectionProps {
  profileId: number | null;
  categoryName: string;
  onExerciseClick: (exercise: ReferenceExerciseDetail) => void;
}

export interface ReferenceTableProps {
  item: ReferenceTableItem;
  onExerciseClick: (exercise: ReferenceExerciseDetail) => void;
}

// ── program-form component props ─────────────────────────────────────────────

export interface MetricsInputProps {
  metrics: ProgramMetric[];
  selected: number[];
  onChange: (ids: number[]) => void;
  error?: string;
}

export interface WorkoutRowProps {
  index: number;
  workoutId: number;
  title: string;
  allWorkouts: AccountWorkout[];
  selectedIds: number[];
  onSelect: (index: number, id: number, title: string) => void;
  onRemove: (index: number) => void;
  dragListeners?: React.HTMLAttributes<HTMLElement>;
}

export interface ProgramFormProps {
  /** null = create mode, number = edit mode */
  programId: number | null;
  duplicateId: number | null;
}

/** Next.js app route props — library program edit (`/library/programs/[id]`) */
export interface LibraryProgramEditPageProps {
  params: Promise<{ id: string }>;
}

/** Sort fields for the Programs list page */
export type ProgramSortField =
  | "title"
  | "workouts-assigned"
  | "created-by"
  | "created-at"
  | "profiles-assigned";
