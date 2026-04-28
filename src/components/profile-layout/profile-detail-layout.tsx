"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useProfileDetail, useProfileScoreBoard } from "@/hooks/use-profile-detail";
import { ProfileImage } from "@/components/profile-image";
import {
  ArrowLeft,
  BarChart2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  FileText,
  FolderOpen,
  MessageSquare,
  Info,
  LayoutDashboard,
  StickyNote,
  Target,
  CheckSquare,
} from "lucide-react";
import type { ProfileScoreBoardItem } from "@/types/profiles";
import { toast } from "sonner";
import { toDashboardStatLabelCase } from "@/helpers/sales";
import {
  profileAgeFromBirthday,
  profileInitials,
  profileNavTabClass,
} from "@/helpers/profile-layout";
import { ProfileStatusBadge } from "@/components/profile-layout/profile-status-badge";
import { getMissingRequiredFields } from "@/lib/profile-form-utils";
import { useUser } from "@/hooks/use-user";
import {
  canClientDo,
  ClientRestriction,
  normalizeAppRole,
} from "@/helpers/feature-permissions";

export function ProfileDetailLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;
  const { data: userData } = useUser();
  const userRole = userData?.data?.roles;

  const { data: profile, isLoading: profileLoading } = useProfileDetail(profileId);
  const { data: scoreBoard, isLoading: scoreBoardLoading } =
    useProfileScoreBoard(profileId);

  const name = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Unnamed"
    : "Profile";

  const age = profileAgeFromBirthday(profile?.birthday);
  const gender = profile?.gender ?? null;
  const scoreBoardItems: ProfileScoreBoardItem[] = Array.isArray(scoreBoard)
    ? (scoreBoard as ProfileScoreBoardItem[])
    : [];

  const isOverview = pathname?.endsWith("/overview") ?? false;
  const isInfo = pathname?.endsWith("/info") ?? false;
  const isNotes = pathname?.endsWith("/notes") ?? false;
  const isGoals = pathname?.endsWith("/goals") ?? false;
  const isFiles = pathname?.endsWith("/files") ?? false;
  const isMessages = pathname?.endsWith("/messages") ?? false;
  const isTasks = pathname?.endsWith("/tasks") ?? false;
  const isProgram = pathname?.endsWith("/program") ?? false;
  const isCalendar = pathname?.endsWith("/calendar") ?? false;
  const isMetrics = pathname?.endsWith("/metrics") ?? false;
  const isTesting = pathname?.endsWith("/testing") ?? false;
  const isReport = pathname?.endsWith("/report") ?? false;
  const isWorkoutRoute = pathname?.includes("/workouts") ?? false;

  const tabsRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const isClient = normalizeAppRole(userRole) === "client";
  const showTab = (restriction: ClientRestriction) =>
    !isClient || canClientDo(userRole, restriction);
  const updateScroll = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    updateScroll();
    el.addEventListener("scroll", updateScroll, { passive: true });
    const ro = new ResizeObserver(updateScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScroll);
      ro.disconnect();
    };
  }, [updateScroll]);

  useEffect(() => {
    if (!profile) return;

    const missing = getMissingRequiredFields(profile);

    // allow the info page itself
    const isInfoPage = pathname.endsWith("info");

    if (missing.length > 0 && !isInfoPage) {
      toast.error("Please fill out the required fields below to continue");
      router.replace(`/profile/${profile.id}/info`);
    }
  }, [profile, pathname, router]);

  if (isWorkoutRoute) return <>{children}</>;

  return (
    <div className="flex min-w-0 flex-1 flex-col px-4 pt-8 md:px-8 lg:px-10">
      {scoreBoardLoading ? (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`scoreboard-skeleton-${i}`}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white px-4 py-3 md:px-5 md:py-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-12 rounded-lg bg-slate-200 md:h-9 md:w-14" />
                <div className="h-4 w-28 rounded bg-slate-100 md:h-5 md:w-32" />
              </div>
            </div>
          ))}
        </div>
      ) : scoreBoardItems.length > 0 ? (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {scoreBoardItems.slice(0, 4).map((item) => (
            <div
              key={item.title}
              className="flex flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 md:flex-row md:items-center md:gap-2.5 md:px-5 md:py-4"
            >
              <p className="text-2xl font-bold text-slate-900 md:text-3xl">
                {item.value ?? "—"}
              </p>
              <p className="text-xs font-semibold text-slate-600 md:text-base">
                {toDashboardStatLabelCase(item.title)}
                {item.measurement ? (
                  <span className="ml-1 text-slate-600">
                    {toDashboardStatLabelCase(item.measurement)}
                  </span>
                ) : null}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        {userRole !== "client" && (
          <Link
            href="/profile-list"
            className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 touch-manipulation md:h-10 md:w-10"
            aria-label="Back to profile list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}

        {profileLoading ? (
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-full bg-slate-200 animate-pulse" />
            <div className="flex flex-col gap-2">
              <div className="h-6 w-40 rounded bg-slate-200 animate-pulse" />
              <div className="h-4 w-28 rounded bg-slate-100 animate-pulse" />
              <div className="h-3 w-32 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 items-start gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 sm:h-16 sm:w-16">
              <ProfileImage
                src={profile?.pic ?? null}
                alt={name}
                fill
                className="h-full w-full object-cover"
                fallback={
                  <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-slate-600">
                    {profileInitials(profile?.first_name, profile?.last_name)}
                  </span>
                }
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold text-slate-900 md:text-3xl">
                  {name}
                </h1>
                <ProfileStatusBadge status={profile?.status} />
              </div>
              {(gender || age != null) && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
                  {gender && <span>{gender}</span>}
                  {gender && age != null && <span className="text-slate-300">·</span>}
                  {age != null && <span>Age: {age}</span>}
                </div>
              )}
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {profile?.email ?? "—"}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex flex-1 flex-col py-8">
        <div className="sticky top-4 z-20">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() =>
                tabsRef.current?.scrollBy({ left: -160, behavior: "smooth" })
              }
              className="absolute left-0 top-0 z-10 flex h-full items-center rounded-l-xl bg-linear-to-r from-slate-100 via-slate-100/90 to-transparent pl-1 pr-3"
            >
              <ChevronLeft className="h-4 w-4 text-slate-500" />
            </button>
          )}
          {canScrollRight && (
            <button
              type="button"
              onClick={() =>
                tabsRef.current?.scrollBy({ left: 160, behavior: "smooth" })
              }
              className="absolute right-0 top-0 z-10 flex h-full items-center rounded-r-xl bg-linear-to-l from-slate-100 via-slate-100/90 to-transparent pr-1 pl-3"
            >
              <ChevronRight className="h-4 w-4 text-slate-500" />
            </button>
          )}
          <div
            ref={tabsRef}
            className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 [-webkit-overflow-scrolling:touch]"
          >
            {showTab("profile_tab.overview") && (
              <Link
                href={id ? `/profile/${id}/overview` : "#"}
                className={profileNavTabClass(isOverview)}
              >
                <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                Overview
              </Link>
            )}
            {showTab("profile_tab.testing") && (
              <Link
                href={id ? `/profile/${id}/testing` : "#"}
                className={profileNavTabClass(isTesting)}
              >
                <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                Testing
              </Link>
            )}
            {showTab("profile_tab.goals") && (
              <Link
                href={id ? `/profile/${id}/goals` : "#"}
                className={profileNavTabClass(isGoals)}
              >
                <Target className="h-3.5 w-3.5 shrink-0" />
                Goals
              </Link>
            )}
            {showTab("profile_tab.metrics") && (
              <Link
                href={id ? `/profile/${id}/metrics` : "#"}
                className={profileNavTabClass(isMetrics)}
              >
                <BarChart2 className="h-3.5 w-3.5 shrink-0" />
                Metrics
              </Link>
            )}
            {showTab("profile_tab.program") && (
              <Link
                href={id ? `/profile/${id}/program` : "#"}
                className={profileNavTabClass(isProgram)}
              >
                <Dumbbell className="h-3.5 w-3.5 shrink-0" />
                Program
              </Link>
            )}
            {showTab("profile_tab.report") && (
              <Link
                href={id ? `/profile/${id}/report` : "#"}
                className={profileNavTabClass(isReport)}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                Report
              </Link>
            )}
            {showTab("profile_tab.calendar") && (
              <Link
                href={id ? `/profile/${id}/calendar` : "#"}
                className={profileNavTabClass(isCalendar)}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                Calendar
              </Link>
            )}
            {showTab("profile_tab.tasks") && (
              <Link
                href={id ? `/profile/${id}/tasks` : "#"}
                className={profileNavTabClass(isTasks)}
              >
                <CheckSquare className="h-3.5 w-3.5 shrink-0" />
                Tasks
              </Link>
            )}
            {showTab("profile_tab.messages") && (
              <Link
                href={id ? `/profile/${id}/messages` : "#"}
                className={profileNavTabClass(isMessages)}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                Messages
              </Link>
            )}
            {showTab("profile_tab.notes") && (
              <Link
                href={id ? `/profile/${id}/notes` : "#"}
                className={profileNavTabClass(isNotes)}
              >
                <StickyNote className="h-3.5 w-3.5 shrink-0" />
                Notes
              </Link>
            )}
            {showTab("profile_tab.files") && (
              <Link
                href={id ? `/profile/${id}/files` : "#"}
                className={profileNavTabClass(isFiles)}
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                Files
              </Link>
            )}
            {showTab("profile_tab.info") && (
              <Link
                href={id ? `/profile/${id}/info` : "#"}
                className={profileNavTabClass(isInfo)}
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                Info
              </Link>
            )}
          </div>
        </div>
        <div className="mt-6 flex-1 min-h-0">{children}</div>
      </div>
    </div>
  );
}
