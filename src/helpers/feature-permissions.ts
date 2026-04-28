export type AppRole = "admin" | "supervisor" | "staff" | "client";

export type AppFeature =
  | "dashboard.all_pages"
  | "dashboard.group_dropdown"
  | "dashboard.user_dropdown"
  | "organization.profiles"
  | "organization.users"
  | "organization.groups"
  | "organization.admin_tab"
  | "library.programs"
  | "library.workouts"
  | "library.exercises"
  | "library.forms"
  | "analytics.all_reports"
  | "profile_options.account_info"
  | "profile_options.settings"
  | "profile_options.crm"
  | "profile_options.billing"
  | "profile_options.active_profile_limit_bar"
  | "profile_options.logout"
  | "selected_profile.add_program"
  | "selected_profile.send_form"
  | "selected_profile.other_actions";

export const ROLE_FEATURE_PERMISSIONS: Record<AppRole, Record<AppFeature, boolean>> = {
  admin: {
    "dashboard.all_pages": true,
    "dashboard.group_dropdown": true,
    "dashboard.user_dropdown": true,
    "organization.profiles": true,
    "organization.users": true,
    "organization.groups": true,
    "organization.admin_tab": true,
    "library.programs": true,
    "library.workouts": true,
    "library.exercises": true,
    "library.forms": true,
    "analytics.all_reports": true,
    "profile_options.account_info": true,
    "profile_options.settings": true,
    "profile_options.crm": true,
    "profile_options.billing": true,
    "profile_options.active_profile_limit_bar": true,
    "profile_options.logout": true,
    "selected_profile.add_program": true,
    "selected_profile.send_form": true,
    "selected_profile.other_actions": true,
  },
  supervisor: {
    "dashboard.all_pages": true,
    "dashboard.group_dropdown": true,
    "dashboard.user_dropdown": true,
    "organization.profiles": true,
    "organization.users": true,
    "organization.groups": false,
    "organization.admin_tab": false,
    "library.programs": true,
    "library.workouts": true,
    "library.exercises": true,
    "library.forms": true,
    "analytics.all_reports": true,
    "profile_options.account_info": true,
    "profile_options.settings": false,
    "profile_options.crm": false,
    "profile_options.billing": false,
    "profile_options.active_profile_limit_bar": false,
    "profile_options.logout": true,
    "selected_profile.add_program": true,
    "selected_profile.send_form": true,
    "selected_profile.other_actions": true,
  },
  staff: {
    "dashboard.all_pages": true,
    "dashboard.group_dropdown": false,
    "dashboard.user_dropdown": false,
    "organization.profiles": true,
    "organization.users": false,
    "organization.groups": false,
    "organization.admin_tab": false,
    "library.programs": true,
    "library.workouts": true,
    "library.exercises": true,
    "library.forms": true,
    "analytics.all_reports": true,
    "profile_options.account_info": true,
    "profile_options.settings": false,
    "profile_options.crm": false,
    "profile_options.billing": false,
    "profile_options.active_profile_limit_bar": true,
    "profile_options.logout": true,
    "selected_profile.add_program": true,
    "selected_profile.send_form": true,
    "selected_profile.other_actions": false,
  },
  client: {
    "dashboard.all_pages": false,
    "dashboard.group_dropdown": false,
    "dashboard.user_dropdown": false,
    "organization.profiles": false,
    "organization.users": false,
    "organization.groups": false,
    "organization.admin_tab": false,
    "library.programs": false,
    "library.workouts": false,
    "library.exercises": false,
    "library.forms": false,
    "analytics.all_reports": false,
    "profile_options.account_info": true,
    "profile_options.settings": false,
    "profile_options.crm": false,
    "profile_options.billing": false,
    "profile_options.active_profile_limit_bar": false,
    "profile_options.logout": true,
    "selected_profile.add_program": false,
    "selected_profile.send_form": false,
    "selected_profile.other_actions": false,
  },
};

export type ClientRestriction =
  | "workouts.create_own"
  | "workouts.manage_programs"
  | "calendar.view"
  | "calendar.create_event"
  | "tasks.create"
  | "notes.edit"
  | "profile_tab.overview"
  | "profile_tab.testing"
  | "profile_tab.goals"
  | "profile_tab.metrics"
  | "profile_tab.program"
  | "profile_tab.report"
  | "profile_tab.calendar"
  | "profile_tab.tasks"
  | "profile_tab.messages"
  | "profile_tab.notes"
  | "profile_tab.files"
  | "profile_tab.info";

export const CLIENT_RESTRICTIONS: Record<ClientRestriction, boolean> = {
  "workouts.create_own": true,
  "workouts.manage_programs": false,
  "calendar.view": true,
  "calendar.create_event": false,
  "tasks.create": false,
  "notes.edit": false,
  // client-visible profile tabs
  "profile_tab.overview": true,
  "profile_tab.testing": false,
  "profile_tab.goals": false,
  "profile_tab.metrics": true,
  "profile_tab.program": true,
  "profile_tab.report": true,
  "profile_tab.calendar": true,
  "profile_tab.tasks": false,
  "profile_tab.messages": true,
  "profile_tab.notes": false,
  "profile_tab.files": true,
  "profile_tab.info": false,
};

export type SelectedProfileAction = "add_program" | "send_form" | "other";

export function normalizeAppRole(role: unknown): AppRole | null {
  const normalized = String(role ?? "")
    .trim()
    .toLowerCase();
  if (
    normalized === "admin" ||
    normalized === "supervisor" ||
    normalized === "staff" ||
    normalized === "client"
  ) {
    return normalized;
  }
  return null;
}

export function canAccessFeature(role: unknown, feature: AppFeature): boolean {
  const normalizedRole = normalizeAppRole(role);
  if (!normalizedRole) return false;
  return ROLE_FEATURE_PERMISSIONS[normalizedRole][feature] ?? false;
}

export function canViewFeature(role: unknown, feature: AppFeature): boolean {
  return canAccessFeature(role, feature);
}

export function canEditFeature(role: unknown, feature: AppFeature): boolean {
  return canAccessFeature(role, feature);
}

export function canAccessSelectedProfileAction(
  role: unknown,
  action: SelectedProfileAction,
): boolean {
  if (action === "add_program") {
    return canAccessFeature(role, "selected_profile.add_program");
  }
  if (action === "send_form") {
    return canAccessFeature(role, "selected_profile.send_form");
  }
  return canAccessFeature(role, "selected_profile.other_actions");
}

export function canClientDo(role: unknown, restriction: ClientRestriction): boolean {
  const normalizedRole = normalizeAppRole(role);
  if (normalizedRole !== "client") return true;
  return CLIENT_RESTRICTIONS[restriction] ?? false;
}
