/** User reference inside an event */
export interface EventUserRef {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  picture?: string | null;
  role?: string | null;
  name?: string | null;
}

/** Profile reference inside an event */
export interface EventProfileRef {
  id: number;
  profile_id?: number;
  first_name: string;
  last_name: string;
  email: string;
}

/** Metric reference inside an event */
export interface EventMetricRef {
  id: number;
  title?: string | null;
  label?: string | null;
  metric?: { id: number; title?: string | null; label?: string | null } | null;
}

/** Workout reference inside an event */
export interface EventWorkoutRef {
  id: number;
  title: string;
}

/** Calendar event item from GET /profiles/:id/events */
export interface CalendarEvent {
  id: number;
  title: string;
  type?: string | null;
  description?: string | null;
  start_at: string;
  end_at: string;
  is_completed?: boolean | null;
  completed_at?: string | null;
  users?: EventUserRef[];
  profiles?: EventProfileRef[];
  metrics?: EventMetricRef[];
  workout?: EventWorkoutRef | null;
  [key: string]: unknown;
}

export interface EventsPagination {
  page: number;
  limit: number;
  from: number;
  to: number;
  total: number;
  last_page: number;
}

export interface EventsListResponse {
  list: CalendarEvent[];
  pagination: EventsPagination;
}

export interface EventsListParams {
  page?: number;
  limit?: number;
  date_from?: string;
  date_to?: string;
}

/** Payload for POST /accounts/:accountId/events */
export interface CreateEventPayload {
  title: string;
  type?: string | null;
  description?: string | null;
  start_at: string;
  end_at: string;
  users?: number[];
  profiles?: number[];
  metrics?: number[];
  workout_id?: number | null;
}

/** Payload for PUT /accounts/:accountId/events/:eventId */
export interface UpdateEventPayload extends CreateEventPayload {
  id: number;
}

// ── Component prop types ─────────────────────────────────────────────────────

/** Data shape emitted by the EventForm onSave callback */
export interface EventFormSaveData {
  title: string;
  description: string;
  date: string;
  start_time: string;
  end_time: string;
  users: number[];
  profiles: number[];
  metrics: number[];
  workout_id: number | null;
}

/** Props for the EventCard sub-component */
export interface EventCardProps {
  event: CalendarEvent;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onComplete: (id: number) => void;
}

/** Props for the EventForm sub-component */
export interface EventFormProps {
  event: CalendarEvent | null | undefined;
  defaultDate?: string;
  defaultTime?: string;
  userOptions: Array<{ id: number; title: string }>;
  profileOptions: Array<{ id: number; title: string }>;
  /** When set, the Profile(s) dropdown is pre-selected with this id and locked. */
  lockedProfileId?: number | null;
  metricOptions: Array<{ id: number; title: string }>;
  workoutOptions: Array<{ id: number; title: string }>;
  onSave: (data: EventFormSaveData) => void;
  onClose: () => void;
  isSaving: boolean;
}

/** Props for the SearchableSelect sub-component */
export interface SearchableSelectProps {
  label: string;
  options: Array<{ id: number; title: string }>;
  value: number | null;
  onChange: (id: number | null) => void;
  placeholder?: string;
}
