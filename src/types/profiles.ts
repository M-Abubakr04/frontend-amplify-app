import type { LucideIcon } from "lucide-react";
import { FileText, SlidersHorizontal, StickyNote, UserPlus } from "lucide-react";

export type ProfileStatusTab =
  | "active"
  | "unassigned"
  | "archived"
  | "template"
  | "all";

/** Error shape for profile status API (e.g. POST /profile/status) when success: false */
export interface ProfileStatusErrorResponse {
  response?: {
    data?: {
      message?: string;
      error?: string | string[];
    };
  };
}

export interface ProfileStaff {
  id: number;
  name: string;
}

export interface ProfileGroup {
  id: number;
  name: string;
  primary_color: string | null;
}

export interface ProfileListItem {
  profile_id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  pic: string | null;
  birthday: string | null;
  age: number | null;
  heightFt?: number | null;
  heightIn?: number | null;
  heightM?: string | null;
  is_parq_completed: number;
  status: string;
  last_test: string | null;
  last_goal: string | null;
  overdue_metrics: number;
  staff: ProfileStaff[];
  groups: ProfileGroup[];
}

export interface ProfilesListData {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  profiles: ProfileListItem[];
}

export interface ProfilesListResponse {
  success?: boolean;
  data: ProfilesListData;
}

export interface ProfilesListParams {
  page: number;
  perPage: number;
  tab: ProfileStatusTab;
  search?: string;
  sort?: string;
  sortBy?: string;
  filter?: string;
  /** Status id. When set, overrides tab-based status. */
  status?: number | null;
  /** 1 for "Unassigned" tab. When set, overrides tab-based without_staff. */
  without_staff?: number | null;
  /** Group id filter for profiles list. */
  group?: number | null;
  /** Staff (user) id filter for profiles list. */
  staff?: number | null;
}

/** Program tree item from GET /account/programs/tree */
export interface ProgramTreeItem {
  id: number;
  title: string;
  workouts?: { id: number; [key: string]: unknown }[];
  [key: string]: unknown;
}

/** GET /account/programs/tree response */
export interface ProgramsTreeResponse {
  programs?: ProgramTreeItem[];
  [key: string]: unknown;
}

/** PAR-Q question from GET /par-questions */
export interface ParQQuestion {
  id: number;
  question?: string;
  title?: string;
  type?: string;
  [key: string]: unknown;
}

/** Uploaded file object returned from upload and used in parq_signature / parq value */
export interface ParqSignatureFile {
  id: number;
  file_name?: string;
  extension?: string;
  path?: string;
  thumbnail_path?: string;
  user?: { id: number; first_name: string; last_name: string };
  created_at?: string;
  updated_at?: string;
}

/** GET /par-questions response */
export interface ParQResponse {
  data: ParQQuestion[];
}

/** POST /upload-file response used for PAR-Q signature uploads */
export interface ParqUploadedFileResponse {
  data: ParqSignatureFile;
}

/** PAR-Q answer item for create profile (no type field; value can be string, number, or signature file object) */
export interface ParQAnswer {
  parq_id: number;
  value: string | number | ParqSignatureFile | null;
}

/** Payload for POST /profile (create profile) – matches API expected shape */
export interface CreateProfilePayload {
  first_name: string;
  last_name: string;
  birthday: string;
  gender: string;
  heightFt?: string | number;
  heightIn?: string | number;
  heightM?: string | number;
  heightCm?: string;
  email?: string;
  phone_number?: string;
  inbody_user_token?: string;
  styku_email?: string;
  evolt_email?: string;
  evolt_phone?: string;
  client_access?: string;
  groups?: number[];
  staffs?: number[];
  primary_group?: number | null;
  pic?: string | { path?: string; id?: number };
  parq_signature?: ParqSignatureFile | null;
  parq?: ParQAnswer[];
  notepad_text?: string;
  measurement_system?: string;
}

/** Account form input */
export interface AccountFormInput {
  id: number;
  input_id?: number;
  type: string;
  label?: string;
  sort?: number;
  from?: number;
  to?: number;
  required?: boolean;
  options?: { id: number; title: string }[];
  placeholder?: string;
  [key: string]: unknown;
}

/** Account form list item */
export interface AccountFormListItem {
  id: number;
  name: string;
  tab_name?: string;
  page?: string[];
  access?: string;
  profiles_assigned?: number | null;
  created_at?: string;
  created_by?: string;
}

/** Account forms list response */
export interface AccountFormsListResponse {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  forms: AccountFormListItem[];
}

/** Account form detail response */
export interface AccountFormResponse {
  data: {
    id: number;
    name: string;
    tab_name?: string;
    description?: string;
    access?: string;
    pages?: string[];
    inputs: AccountFormInput[];
    creator?: {
      id: number;
      first_name: string;
      last_name: string;
    };
    [key: string]: unknown;
  };
}

/** Form answer for submission */
export interface FormAnswer {
  input_id: number;
  value: string | number | null;
}

/** Form submission payload */
export interface FormSubmissionPayload {
  form_id: number;
  answers: FormAnswer[];
}

/** GET /profile/:id – single profile detail (data wrapper) */
export interface ProfileDetail {
  id: number;
  profile_id?: number;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  pic?: string | null;
  birthday?: string | null;
  gender?: string | null;
  status?: string | null;
  measurement_system?: string | null;
  heightFt?: number | string | null;
  heightIn?: number | string | null;
  heightM?: number | string | null;
  heightCm?: string | null;
  phone_number?: string | null;
  inbody_user_token?: string | null;
  styku_email?: string | null;
  evolt_email?: string | null;
  evolt_phone?: string | null;
  client_access?: string | number | null;
  groups?: number[];
  staffs?: number[];
  users?: { id: number; name?: string; first_name?: string; last_name?: string }[];
  primary_group?: number | null;
  notepad_text?: string | null;
  /** API returns parq with id (string) and value; we normalize to parq_id (number) in UI */
  parq?: { id?: string; parq_id?: number; value?: string | number | null }[];
  parq_signature?: ParqSignatureFile | null;
  [key: string]: unknown;
}

export interface ProfileDetailResponse {
  data: ProfileDetail;
}

/** Single item from GET /profile/:id/score-board */
export interface ProfileScoreBoardItem {
  title: string;
  measurement: string;
  value: string | number;
}

/** GET /profile/:id/score-board – returns array of stat items */
export interface ProfileScoreBoardResponse {
  data?: ProfileScoreBoardItem[];
}

/** Journal note item from GET /profile/:id/notes (list or single) */
export interface ProfileNoteItem {
  id: number;
  note_date?: string | null;
  note_text?: string | null;
  is_private?: number | null;
  metric_id?: number | null;
  exercise_id?: number | null;
  /** List response may use metrics (flat) or metric (nested) */
  metrics?: {
    category?: string;
    metric?: string;
    category_name?: string;
    name?: string;
  } | null;
  metric?: { category_name?: string; name?: string } | null;
  exercise?: { id: number; title: string } | null;
  created_by?: string | { full_name?: string } | null;
  [key: string]: unknown;
}

export interface ProfileGoalItem {
  id: number;
  category: string;
  metric: string;
  name: string;
  date: string;
  dateYmd: string;
  result: string;
  classification: string | null;
  goal_date: string | null;
  goal_value:
    | string
    | number
    | { name: string; value: string | number | null }[]
    | null;
  type?: "time" | "array" | string | null;
}

export interface ProfileGoalsResponse {
  success: boolean;
  data: ProfileGoalItem[];
}

export interface SaveProfileGoalPayload {
  category: string;
  name: string;
  goal_value:
    | string
    | number
    | { name: string; value: string | number | null }[]
    | null;
  goal_date: string | null;
}

/** Shared props for GoalRow and GoalCard sub-components */
export interface GoalRowProps {
  goal: ProfileGoalItem;
  index: number;
  onValueChange: (i: number, v: any) => void;
  onDateChange: (i: number, d: string) => void;
  onArrayValueChange: (gi: number, ai: number, v: any) => void;
  measurementSystem: string;
}

/** Props for the GoalValueInput sub-component */
export interface GoalValueInputProps {
  goal: ProfileGoalItem;
  index: number;
  onValueChange: (i: number, v: any) => void;
  onArrayValueChange: (gi: number, ai: number, v: any) => void;
  measurementSystem: string;
  fullWidth?: boolean;
}

export interface HighPriorityMetricItem {
  metric?: string;
  classification?: string;
  date?: string;
  days?: number | string;
}

export interface CircumferenceItem {
  label?: string;
  value?: number | string;
}

export interface ActiveMetricItem {
  list_title?: string;
  title?: string;
  label?: string;
  type?: string;
  [key: string]: unknown;
}

export interface RecentMetricPoint {
  date?: string;
  value?: number | string;
  classification?: string | number;
}

export interface ProfileFormListItem {
  id: number;
  name?: string;
  tab_name?: string;
  pages?: string[];
  [key: string]: unknown;
}

export interface ProfileFormDetailInput {
  id?: number;
  input_id?: number;
  type: string;
  label?: string;
  sort?: number;
  value?:
    | string
    | number
    | { id?: number; path?: string; thumbnail_path?: string; [key: string]: unknown }
    | null;
  from?: number;
  to?: number;
  [key: string]: unknown;
}

export interface ProfileFormDetailResponse {
  data: {
    form: { id: number; name?: string; tab_name?: string; description?: string };
    inputs: ProfileFormDetailInput[];
  };
}

export interface ProfileMetricItem {
  metric_id: number;
  category?: string | null;
  subcategory?: string | null;
  metric?: string;
  pseudonym?: string;
  list_order?: string;
  days_between?: number | null;
  is_show?: number;
  is_mandatory?: boolean;
  testing?: number;
  assessment?: { assessment: string; value: number }[];
  [key: string]: unknown;
}

/** POST /profile/:id/metrics — update single metric (is_show, days_between). */
export interface ProfileMetricUpdatePayload {
  metric_id: number;
  is_show?: number;
  days_between?: number | null;
}

/** Props for profile info metric management table row */
export interface MetricManagementRowProps {
  item: ProfileMetricItem;
  onUpdate: (payload: ProfileMetricUpdatePayload) => void;
  isPending: boolean;
}

/** Props for profile info metric management mobile card */
export interface MetricManagementCardProps {
  item: ProfileMetricItem;
  onUpdate: (payload: ProfileMetricUpdatePayload) => void;
  isPending: boolean;
}

export interface ProfileExerciseItem {
  id: number;
  title: string;
  [key: string]: unknown;
}

/** Props for the NotepadBlock sub-component */
export interface NotepadBlockProps {
  initialText: string;
  onSave: (text: string) => void;
  isSaving: boolean;
}

/** Payload emitted by NoteFormFields onSave callback */
export interface NoteFormSavePayload {
  note_date: string;
  note_text: string;
  metric_id: number | null;
  exercise_id: number | null;
  is_private: number;
}

/** Props for the NoteFormFields sub-component */
export interface NoteFormFieldsProps {
  editingNote: ProfileNoteItem | null | undefined;
  metricOptions: import("@/types/metrics").MetricOption[];
  profileExercises: ProfileExerciseItem[];
  onSave: (payload: NoteFormSavePayload) => void;
  isSaving: boolean;
  onClose: () => void;
}

/** Props for the ProgressPhotoSlot sub-component */
export interface ProgressPhotoSlotProps {
  item: {
    file?: { path?: string };
    path?: string;
    thumbnail_path?: string;
    test_date?: string;
    id?: number;
  };
}

export interface ProfileNotesListResponse {
  data: ProfileNoteItem[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from?: number;
    to?: number;
  };
}

/** Tab ID type for the profile list page (status id, "unassigned", or "all") */
export type ProfileListTabId = number | "unassigned" | "all";

/** Uploaded photo reference returned after profile photo upload */
export type UploadedPhoto = { id: number; path?: string; thumbnail_path?: string };

export interface ProgressPhotoUploadModalProps {
  profileId: number | string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ProfileInfoPageTabDef {
  id: number;
  label: string;
  icon: LucideIcon;
}

export const PROFILE_INFO_PAGE_TABS: ProfileInfoPageTabDef[] = [
  { id: 0, label: "Profile Info", icon: UserPlus },
  { id: 1, label: "Metric Management", icon: SlidersHorizontal },
  { id: 2, label: "PAR-Q", icon: FileText },
  { id: 3, label: "Notepad", icon: StickyNote },
];
