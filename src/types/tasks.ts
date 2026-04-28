/** Task user (assignee) inside a task */
export interface TaskUserRef {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  picture?: string | null;
  role?: string | null;
  last_login?: string | null;
  name?: string | null;
  groups?: number[];
}

/** Task creator inside a task */
export type TaskCreatorRef = TaskUserRef;

/** Profile reference attached to a task */
export interface TaskProfileRef {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  gender?: string | null;
  photo?: string | null;
  birthday_at?: string | null;
}

/** Task item from GET /profiles/:id/tasks (list or single) */
export interface TaskItem {
  id: number;
  title: string;
  type?: string | null;
  priority?: string | null;
  description?: string | null;
  perform_at?: string | null;
  creator?: TaskCreatorRef | null;
  profiles?: TaskProfileRef[];
  users?: TaskUserRef[];
  is_completed?: boolean | null;
  completed_at?: string | null;
  completed_by?: {
    id?: number;
    name?: string;
    first_name?: string;
    last_name?: string;
    [key: string]: unknown;
  } | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface TasksPagination {
  page: number;
  limit: number;
  from: number;
  to: number;
  total: number;
  last_page: number;
}

export interface TasksListResponse {
  list: TaskItem[];
  pagination: TasksPagination;
}

/** Payload for create task (v2) */
export interface CreateTaskPayload {
  title: string;
  type?: string | null;
  priority?: string | null;
  description?: string | null;
  perform_at?: string | null;
  /** Staff user IDs to assign the task to */
  users?: number[];
  /** Profile IDs this task belongs to */
  profiles?: number[];
}

/** Payload for PUT (update) – same shape as create + id */
export interface UpdateTaskPayload extends CreateTaskPayload {
  id: number;
  is_completed?: boolean | null;
}

/** Payload shape used by the task form (create/edit) */
export type TaskFormPayload = {
  title: string;
  type?: string | null;
  priority?: string | null;
  description?: string | null;
  perform_at?: string | null;
  user_ids?: number[];
  profile_ids?: number[];
};

/** Props for the TaskForm sub-component */
export interface TaskFormProps {
  task: TaskItem | null | undefined;
  onSave: (payload: TaskFormPayload) => void;
  onClose: () => void;
  isSaving: boolean;
  staffOptions: Array<{ id: number; title: string }>;
  profileOptions: Array<{ id: number; title: string }>;
  /** When set, the Profile(s) dropdown is pre-selected and locked. */
  lockedProfileId?: number | null;
}

export interface ProfileTasksListParams {
  page?: number;
  limit?: number;
  search?: string;
  date_from?: string;
  date_to?: string;
  is_completed?: number | null;
  types?: string[];
}
