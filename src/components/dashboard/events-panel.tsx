"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAccountEventsList,
  useAccountEvent,
  DASHBOARD_EVENTS_KEY,
  DASHBOARD_EVENTS_STATS_KEY,
} from "@/hooks/use-dashboard";
import { useUpdateEvent } from "@/hooks/use-events";
import { useUsersList } from "@/hooks/use-users";
import { useProfilesList } from "@/hooks/use-profiles-list";
import { useAccountMetrics, useAccountWorkouts } from "@/hooks/use-programs";
import { apiClient } from "@/lib/api-client";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal";
import { EventForm } from "@/components/calendar/event-form";
import { toApiUtcDatetime } from "@/helpers/calendar";
import {
  formatDashboardTime,
  formatDashboardCalendarHour,
  groupEventsByDay,
  dayToRange,
  todayDateStr,
  extractHourMinute,
} from "@/helpers/dashboard";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import type { EventFormSaveData } from "@/types/events";
import type { MultiSelectOption } from "@/components/ui/multi-select-dropdown";
import type {
  DashboardCalendarTimeGridProps,
  DashboardEventsPanelProps,
} from "@/types/dashboard";
import {
  DASHBOARD_CALENDAR_HOUR_INDICES,
  DASHBOARD_EVENTS_AGENDA_PAGE_SIZE,
} from "@/types/dashboard";
import type { CalendarEvent } from "@/types/events";

export function DashboardEventsPanel({
  accountId,
  weekRange,
  todayRange,
  userIds = [],
}: DashboardEventsPanelProps) {
  const queryClient = useQueryClient();

  // Main view: agenda or calendar
  const [eventsView, setEventsView] = useState<"agenda" | "calendar">("agenda");

  // Agenda: date filter
  const [agendaFilter, setAgendaFilter] = useState<"today" | "week">("week");
  const [openDateFilter, setOpenDateFilter] = useState(false);
  const dateFilterRef = useRef<HTMLDivElement>(null);

  // Calendar: selected date
  const [calendarDate, setCalendarDate] = useState<string>(todayDateStr());

  // Agenda pagination
  const [eventPage, setEventPage] = useState(1);
  const [limit, setLimit] = useState(DASHBOARD_EVENTS_AGENDA_PAGE_SIZE);

  const [completingId, setCompletingId] = useState<number | null>(null);

  // Edit modal
  const [editEventId, setEditEventId] = useState<number | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const updateEventMutation = useUpdateEvent(accountId);

  const { data: editEventData, isLoading: editLoading } = useAccountEvent(
    accountId,
    editEventId,
    eventModalOpen && editEventId != null,
  );

  const { data: usersData } = useUsersList();
  const { data: profilesListData } = useProfilesList({
    page: 1,
    perPage: 1000,
    tab: "active",
  });
  const { data: metricsData } = useAccountMetrics();
  const { data: workoutsData } = useAccountWorkouts([], eventModalOpen);

  const userOptions = useMemo<MultiSelectOption[]>(
    () =>
      (usersData?.data ?? []).map((u) => ({
        id: u.id,
        title: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email || "",
      })),
    [usersData],
  );

  const profileOptions = useMemo<MultiSelectOption[]>(
    () =>
      (profilesListData?.data?.profiles ?? []).map((p) => ({
        id: p.profile_id,
        title:
          `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() ||
          p.email ||
          String(p.profile_id),
      })),
    [profilesListData],
  );

  const metricOptions = useMemo<MultiSelectOption[]>(
    () => (metricsData ?? []).map((m) => ({ id: m.metric_id, title: m.metric })),
    [metricsData],
  );

  const workoutOptions = useMemo(() => workoutsData?.workouts ?? [], [workoutsData]);

  const openEditModal = (id: number) => {
    setEditEventId(id);
    setFormKey((k) => k + 1);
    setEventModalOpen(true);
  };

  const closeEventModal = () => {
    setEventModalOpen(false);
    setEditEventId(null);
  };

  const handleSaveEvent = (formData: EventFormSaveData) => {
    if (editEventId == null) return;
    updateEventMutation.mutate(
      {
        id: editEventId,
        title: formData.title,
        type: "default",
        description: formData.description || null,
        start_at: toApiUtcDatetime(formData.date, formData.start_time),
        end_at: toApiUtcDatetime(formData.date, formData.end_time),
        profiles: formData.profiles,
        users: formData.users,
        metrics: formData.metrics,
        workout_id: formData.workout_id,
      },
      {
        onSuccess: () => {
          closeEventModal();
          queryClient.invalidateQueries({ queryKey: [DASHBOARD_EVENTS_KEY] });
          queryClient.invalidateQueries({ queryKey: [DASHBOARD_EVENTS_STATS_KEY] });
        },
      },
    );
  };

  // Date range for API
  const agendaRange =
    eventsView === "agenda"
      ? agendaFilter === "today"
        ? todayRange
        : weekRange
      : dayToRange(calendarDate);

  useEffect(() => {
    if (!openDateFilter) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dateFilterRef.current?.contains(e.target as Node)) return;
      setOpenDateFilter(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openDateFilter]);

  const { data, isLoading, isError, refetch } = useAccountEventsList(accountId, {
    page: eventsView === "agenda" ? eventPage : 1,
    limit: eventsView === "agenda" ? limit : 200,
    date_from: agendaRange.from,
    date_to: agendaRange.to,
    user_ids: userIds,
  });

  const events = useMemo(() => data?.list ?? [], [data?.list]);
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const lastPage = pagination?.last_page ?? 1;
  const from = pagination?.from ?? (total === 0 ? 0 : (eventPage - 1) * limit + 1);
  const to = pagination?.to ?? Math.min(eventPage * limit, total);
  const groupedEvents = useMemo(() => groupEventsByDay(events), [events]);

  const handleComplete = async (id: number) => {
    if (!accountId) return;
    setCompletingId(id);
    try {
      await apiClient.post(
        `/accounts/${accountId}/events/complete`,
        { ids: [id] },
        { baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2, timeout: 60000 },
      );
      toast.success("Event marked as completed.");
      queryClient.invalidateQueries({ queryKey: [DASHBOARD_EVENTS_KEY] });
      queryClient.invalidateQueries({ queryKey: [DASHBOARD_EVENTS_STATS_KEY] });
    } catch {
      toast.error("Failed to complete event.");
    } finally {
      setCompletingId(null);
    }
  };

  const agendaFilterLabel = agendaFilter === "today" ? "Today" : "This Week";

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Events
          </h2>
          {total > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-900/5">
              {total} total
            </span>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          {/* Agenda / Calendar main toggle */}
          <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
            {(["agenda", "calendar"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setEventsView(v);
                  setEventPage(1);
                }}
                className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-all duration-200 ${
                  eventsView === v
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                {v === "agenda" ? "Agenda" : "Calendar"}
              </button>
            ))}
          </div>

          {eventsView === "agenda" ? (
            <>
              {/* Date range filter */}
              <div ref={dateFilterRef} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDateFilter((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100"
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span>{agendaFilterLabel}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${openDateFilter ? "rotate-180" : ""}`}
                  />
                </button>
                {openDateFilter && (
                  <div className="absolute left-0 top-full z-50 mt-2 min-w-[180px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Date range
                      </p>
                    </div>
                    <div className="py-1">
                      {(
                        [
                          { label: "Today", value: "today" },
                          { label: "This Week", value: "week" },
                        ] as const
                      ).map((opt) => {
                        const isSelected = agendaFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setAgendaFilter(opt.value);
                              setEventPage(1);
                              setOpenDateFilter(false);
                            }}
                            className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white"}`}
                            >
                              {isSelected ? <Check className="h-3 w-3" /> : null}
                            </span>
                            <span className="font-medium text-slate-700">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Per-page */}
              <div className="ml-auto">
                <select
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setEventPage(1);
                  }}
                >
                  {PER_PAGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            /* Calendar: date picker */
            <input
              type="date"
              value={calendarDate}
              onChange={(e) => setCalendarDate(e.target.value || todayDateStr())}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          )}
        </div>
      </header>

      {/* Body */}
      <div
        className={`min-h-100 flex-1 ${eventsView === "calendar" ? "overflow-y-auto" : ""}`}
      >
        {isLoading ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 py-16">
            <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
            <p className="text-sm text-slate-500">Loading events…</p>
          </div>
        ) : isError ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-4 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
              <AlertCircle className="h-7 w-7 text-red-500" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                Unable to load events
              </h3>
              <p className="text-sm text-slate-500">
                Something went wrong. You can try again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
            >
              Try again
            </button>
          </div>
        ) : eventsView === "calendar" ? (
          <CalendarTimeGrid
            events={events}
            onComplete={handleComplete}
            onEdit={openEditModal}
            completingId={completingId}
          />
        ) : groupedEvents.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
              <CalendarDays className="h-10 w-10 text-slate-300" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">No events found</h3>
            <p className="text-sm text-slate-500">
              No events scheduled {agendaFilter === "today" ? "today" : "this week"}.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {groupedEvents.map(({ label, items }) => (
              <div key={label}>
                <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {label}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 bg-white">
                  {items.map((ev, idx) => {
                    const profiles = ev.profiles ?? [];
                    const users = ev.users ?? [];
                    return (
                      <div
                        key={ev.id}
                        className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50/80 md:gap-4 md:px-6 md:py-4"
                        style={{ animationDelay: `${idx * 30}ms` }}
                      >
                        {/* Time column — labeled on desktop, compact on mobile */}
                        <div className="shrink-0 pt-0.5">
                          {/* Mobile: single line "9:00 am – 10:00 am" */}
                          <p className="text-xs font-medium text-slate-500 md:hidden">
                            {formatDashboardTime(ev.start_at)}
                            {ev.end_at && (
                              <span className="text-slate-400">
                                {" "}
                                – {formatDashboardTime(ev.end_at)}
                              </span>
                            )}
                          </p>
                          {/* Desktop: labeled Start / End stacked */}
                          <div className="hidden w-28 space-y-1 md:block">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                Start
                              </span>
                              <span className="text-xs font-medium text-slate-600">
                                {formatDashboardTime(ev.start_at)}
                              </span>
                            </div>
                            {ev.end_at && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  End
                                </span>
                                <span className="text-xs font-medium text-slate-600">
                                  {formatDashboardTime(ev.end_at)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-400" />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(ev.id)}
                            className={`text-left font-semibold transition-colors hover:text-blue-600 ${ev.is_completed ? "text-slate-400 line-through" : "text-slate-900"} block`}
                          >
                            {ev.title}
                          </button>
                          {(profiles.length > 0 || users.length > 0) && (
                            <div className="mt-1.5 space-y-0.5">
                              {profiles.length > 0 && (
                                <p className="truncate text-xs text-slate-500">
                                  <span className="font-semibold text-slate-400">
                                    Profiles{" "}
                                  </span>
                                  {profiles.map((p, i) => (
                                    <span key={p.id}>
                                      {i > 0 && ", "}
                                      <Link
                                        href={`/profile/${p.profile_id ?? p.id}/overview`}
                                        className="underline-offset-2 hover:text-blue-600 hover:underline"
                                      >
                                        {[p.first_name, p.last_name]
                                          .filter(Boolean)
                                          .join(" ")}
                                      </Link>
                                    </span>
                                  ))}
                                </p>
                              )}
                              {users.length > 0 && (
                                <p className="truncate text-xs text-slate-500">
                                  <span className="font-semibold text-slate-400">
                                    Users{" "}
                                  </span>
                                  {users
                                    .map(
                                      (u) =>
                                        [u.first_name, u.last_name]
                                          .filter(Boolean)
                                          .join(" ") || u.email,
                                    )
                                    .join(", ")}
                                </p>
                              )}
                            </div>
                          )}
                          {/* {ev.type && (
                            <span className="mt-1 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/10 bg-blue-50">
                              {ev.type}
                            </span>
                          )} */}
                        </div>
                        <div className="flex translate-x-1 transform items-center justify-end gap-1 opacity-100 transition-all md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                          {!ev.is_completed && (
                            <button
                              type="button"
                              onClick={() => handleComplete(ev.id)}
                              disabled={completingId === ev.id}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                              title="Mark complete"
                            >
                              {completingId === ev.id ? (
                                <Activity className="h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(ev.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            title="Edit event"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination (agenda only) */}
      {eventsView === "agenda" && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 sm:flex-row sm:px-6">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-700">{from}</span>–
            <span className="font-medium text-slate-700">{to}</span> of{" "}
            <span className="font-medium text-slate-700">{total}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={eventPage <= 1}
              onClick={() => eventPage > 1 && setEventPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              type="button"
              disabled={eventPage >= lastPage}
              onClick={() => eventPage < lastPage && setEventPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Edit event modal */}
      <ResponsiveModal
        open={eventModalOpen}
        onOpenChange={(o) => {
          if (!o) closeEventModal();
        }}
      >
        <ResponsiveModalContent className="sm:max-w-lg">
          <ResponsiveModalHeader className="px-4 pb-4 pt-4 md:px-0">
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <ResponsiveModalTitle>Edit Event</ResponsiveModalTitle>
                <ResponsiveModalDescription>
                  Update the event details.
                </ResponsiveModalDescription>
              </div>
            </div>
          </ResponsiveModalHeader>
          {editEventId != null && editLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="relative">
                <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
            </div>
          ) : (
            <EventForm
              key={formKey}
              event={editEventId != null ? editEventData : null}
              userOptions={userOptions}
              profileOptions={profileOptions}
              metricOptions={metricOptions}
              workoutOptions={workoutOptions}
              onSave={handleSaveEvent}
              onClose={closeEventModal}
              isSaving={updateEventMutation.isPending}
            />
          )}
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}

// ─── Calendar time grid ────────────────────────────────────────────────────────

function CalendarTimeGrid({
  events,
  onComplete,
  onEdit,
  completingId,
}: DashboardCalendarTimeGridProps) {
  const SLOT_HEIGHT = 64;

  const byHour = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>();
    for (const ev of events) {
      const hm = extractHourMinute(ev.start_at);
      const hour = hm?.hour ?? 0;
      if (!map.has(hour)) map.set(hour, []);
      map.get(hour)!.push(ev);
    }
    return map;
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-4 py-24 text-center">
        <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
          <CalendarDays className="h-10 w-10 text-slate-300" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">No events planned</h3>
        <p className="text-sm text-slate-500">No events are planned for this date.</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto">
      {DASHBOARD_CALENDAR_HOUR_INDICES.map((h) => {
        const eventsInSlot = byHour.get(h) ?? [];
        return (
          <div
            key={h}
            className="flex border-b border-slate-100"
            style={{ minHeight: SLOT_HEIGHT }}
          >
            <div className="w-16 shrink-0 border-r border-slate-100 py-2 pr-3 text-right text-[11px] font-medium text-slate-400">
              {formatDashboardCalendarHour(h)}
            </div>
            <div className="flex flex-1 flex-col gap-1 p-1">
              {eventsInSlot.map((ev) => {
                const profiles = ev.profiles ?? [];
                return (
                  <div
                    key={ev.id}
                    className={`group flex items-start justify-between rounded-lg border px-3 py-2 transition-colors hover:bg-slate-50/80 ${ev.is_completed ? "border-slate-100 bg-slate-50" : "border-blue-100 bg-blue-50/60"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onEdit(ev.id)}
                        className={`text-left text-xs font-semibold hover:text-blue-600 ${ev.is_completed ? "text-slate-400 line-through" : "text-slate-900"}`}
                      >
                        {ev.title}
                      </button>
                      {profiles.length > 0 && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {profiles.map((p, i) => (
                            <span key={p.id}>
                              {i > 0 && ", "}
                              <Link
                                href={`/profile/${p.profile_id ?? p.id}/overview`}
                                className="underline-offset-2 hover:text-blue-600 hover:underline"
                              >
                                {[p.first_name, p.last_name].filter(Boolean).join(" ")}
                              </Link>
                            </span>
                          ))}
                        </p>
                      )}
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {formatDashboardTime(ev.start_at)}
                        {ev.end_at ? ` – ${formatDashboardTime(ev.end_at)}` : ""}
                      </p>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      {!ev.is_completed && (
                        <button
                          type="button"
                          onClick={() => onComplete(ev.id)}
                          disabled={completingId === ev.id}
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-40"
                          title="Mark complete"
                        >
                          {completingId === ev.id ? (
                            <Activity className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(ev.id)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-blue-50 hover:text-blue-600"
                        title="Edit event"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
