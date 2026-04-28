import {
  canAccessFeature,
  type AppFeature,
  type AppRole,
} from "@/helpers/feature-permissions";

export type GuardedRoute = {
  href: string;
  feature: AppFeature;
};

export const GUARDED_ROUTES: GuardedRoute[] = [
  { href: "/profile-list", feature: "organization.profiles" },
  { href: "/users", feature: "organization.users" },
  { href: "/groups", feature: "organization.groups" },
  { href: "/programs", feature: "library.programs" },
  { href: "/workouts", feature: "library.workouts" },
  { href: "/exercises", feature: "library.exercises" },
  { href: "/forms", feature: "library.forms" },
  { href: "/analytics", feature: "analytics.all_reports" },
  { href: "/account/info", feature: "profile_options.account_info" },
  { href: "/account/settings", feature: "profile_options.settings" },
  { href: "/account/crm", feature: "profile_options.crm" },
  { href: "/account/billing", feature: "profile_options.billing" },
];

export function routeMatches(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function organizationFallback(role: AppRole): string | null {
  if (canAccessFeature(role, "organization.profiles")) return "/profile-list";
  if (canAccessFeature(role, "organization.users")) return "/users";
  if (canAccessFeature(role, "organization.groups")) return "/groups";
  return null;
}

function libraryFallback(role: AppRole): string | null {
  if (canAccessFeature(role, "library.programs")) return "/programs";
  if (canAccessFeature(role, "library.workouts")) return "/workouts";
  if (canAccessFeature(role, "library.exercises")) return "/exercises";
  if (canAccessFeature(role, "library.forms")) return "/forms";
  return null;
}

export function fallbackForRoute(pathname: string, role: AppRole, id?: number): string {
  if (role === "client") return `/profile/${id}/overview`;
  if (
    routeMatches(pathname, "/profile-list") ||
    routeMatches(pathname, "/users") ||
    routeMatches(pathname, "/groups")
  ) {
    return organizationFallback(role) ?? "/dashboard/main";
  }
  if (
    routeMatches(pathname, "/programs") ||
    routeMatches(pathname, "/workouts") ||
    routeMatches(pathname, "/exercises") ||
    routeMatches(pathname, "/forms")
  ) {
    return libraryFallback(role) ?? "/dashboard/main";
  }
  if (routeMatches(pathname, "/analytics")) {
    return canAccessFeature(role, "analytics.all_reports")
      ? "/analytics/reports-list"
      : "/dashboard/main";
  }
  if (
    routeMatches(pathname, "/account/info") ||
    routeMatches(pathname, "/account/settings") ||
    routeMatches(pathname, "/account/crm") ||
    routeMatches(pathname, "/account/billing")
  ) {
    if (canAccessFeature(role, "profile_options.account_info")) return "/account/info";
    return "/dashboard/main";
  }
  return "/dashboard/main";
}
