"use client";

import { useParams } from "next/navigation";
import { useState, useRef, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import type FullCalendarType from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { DatesSetArg, EventClickArg } from "@fullcalendar/core";

const FullCalendar = dynamic(() => import("@/components/calendar-wrapper"), {
  ssr: false,
});

import {
  useProfileEventsList,
  useProfileEventsAll,
  useProfileEvent,
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvents,
  useCompleteEvents,
} from "@/hooks/use-events";
import { useAccountId } from "@/hooks/use-account";
import { useUsersList } from "@/hooks/use-users";
import { useAccountWorkouts, useAccountMetrics } from "@/hooks/use-programs";
import { useProfileDetail } from "@/hooks/use-profile-detail";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import {
  CalendarDays,
  Check,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Filter,
  List,
  LayoutGrid,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import { formatDateRangeLabel, formatShortDate } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import {
  toYMD,
  toApiUtcDatetime,
  toUtcRangeStart,
  toUtcRangeEnd,
  formatDisplayTime,
  getWeekRange,
  buildCalendarTitle,
  getDayLabel,
  getPersonName,
} from "@/helpers/calendar";
import type { MultiSelectOption } from "@/components/ui/multi-select-dropdown";
import type { CalendarEvent, EventFormSaveData } from "@/types/events";
import { EventCard } from "@/components/calendar/event-card";
import { EventForm } from "@/components/calendar/event-form";

// ─── CalendarPage ─────────────────────────────────────────────────────────────

export function ProfileIdCalendarPageView() {
  const params = useParams<{ id: string }>();
  const profileId = params?.id ?? null;
  const accountId = useAccountId();

  const calRef = useRef<FullCalendarType>(null);
  const isMobile = useIsMobile();

  // ── Tab ──
  const [tab, setTab] = useState<"calendar" | "agenda">("calendar");

  // ── View mode (agenda) ──
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  // ── Calendar tab ──
  const [calView, setCalView] = useState<"day" | "week">("week");
  const effectiveCalView = isMobile ? "day" : calView;
  const [calDate, setCalDate] = useState(() => toYMD(new Date()));
  const initWeek = getWeekRange(new Date());
  const [calRangeFrom, setCalRangeFrom] = useState(() => toYMD(initWeek.from));
  const [calRangeTo, setCalRangeTo] = useState(() => toYMD(initWeek.to));

  // ── Agenda tab ──
  const [agendaMode, setAgendaMode] = useState<"day" | "period">("day");
  const [agendaDate, setAgendaDate] = useState(() => toYMD(new Date()));
  const [periodFrom, setPeriodFrom] = useState(() => toYMD(new Date()));
  const [periodTo, setPeriodTo] = useState(() => toYMD(new Date()));
  const [agendaPage, setAgendaPage] = useState(1);
  const [agendaLimit, setAgendaLimit] = useState(10);

  // ── Filter dropdown (tasks-page portal pattern) ──
  const [filterOpen, setFilterOpen] = useState(false);
  const filterBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    const handle = (e: MouseEvent) => {
      if (filterBtnRef.current?.contains(e.target as Node)) return;
      setFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [filterOpen]);

  // ── Modals ──
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editEventId, setEditEventId] = useState<number | null>(null);
  const [deleteIds, setDeleteIds] = useState<number[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>();
  const [modalDefaultTime, setModalDefaultTime] = useState<string | undefined>();
  const [formKey, setFormKey] = useState(0);

  // ── Dropdown data for event form ──
  const { data: usersData } = useUsersList();
  const { data: metricsData } = useAccountMetrics();
  const { data: workoutsData } = useAccountWorkouts([], eventModalOpen);
  const { data: profileDetail } = useProfileDetail(profileId);

  const userOptions = useMemo<MultiSelectOption[]>(
    () =>
      (usersData?.data ?? []).map((u) => ({
        id: u.id,
        title: `${u.first_name} ${u.last_name}`.trim() || u.email,
      })),
    [usersData],
  );

  const profileOptions = useMemo<MultiSelectOption[]>(() => {
    if (!profileId || !profileDetail) return [];
    const numId = parseInt(String(profileId), 10);
    const name =
      `${profileDetail.first_name ?? ""} ${profileDetail.last_name ?? ""}`.trim() ||
      profileDetail.email ||
      String(numId);
    return [{ id: numId, title: name }];
  }, [profileId, profileDetail]);

  const metricOptions = useMemo<MultiSelectOption[]>(
    () =>
      (metricsData ?? []).map((m) => ({
        id: m.metric_id,
        title: m.metric,
      })),
    [metricsData],
  );

  const workoutOptions = useMemo(() => workoutsData?.workouts ?? [], [workoutsData]);

  // ── Data fetching ──
  const { data: calEventsData } = useProfileEventsAll(profileId, {
    date_from: calRangeFrom ? toUtcRangeStart(calRangeFrom) : undefined,
    date_to: calRangeTo ? toUtcRangeEnd(calRangeTo) : undefined,
  });

  const agendaDateFrom = agendaMode === "day" ? agendaDate : periodFrom;
  const agendaDateTo = agendaMode === "day" ? agendaDate : periodTo;

  const { data: agendaListData, isLoading: agendaLoading } = useProfileEventsList(
    profileId,
    {
      page: agendaMode === "day" ? agendaPage : 1,
      limit: agendaMode === "day" ? agendaLimit : 500,
      date_from: agendaDateFrom ? toUtcRangeStart(agendaDateFrom) : undefined,
      date_to: agendaDateTo ? toUtcRangeEnd(agendaDateTo) : undefined,
    },
  );

  const { data: editEventData, isLoading: editLoading } = useProfileEvent(
    profileId,
    editEventId,
    eventModalOpen && editEventId != null,
  );

  // ── Mutations ──
  const createMutation = useCreateEvent(accountId);
  const updateMutation = useUpdateEvent(accountId);
  const deleteMutation = useDeleteEvents(accountId);
  const completeMutation = useCompleteEvents(accountId);

  // ── FullCalendar events ──
  const fcEvents = useMemo(
    () =>
      (calEventsData?.list ?? []).map((e) => ({
        id: String(e.id),
        title: e.title,
        start: e.start_at,
        end: e.end_at,
        backgroundColor: e.is_completed ? "#10b981" : "#818cf8",
        borderColor: e.is_completed ? "#059669" : "#6366f1",
        textColor: "#ffffff",
      })),
    [calEventsData?.list],
  );

  // ── Titles ──
  const calendarTitle = useMemo(
    () => buildCalendarTitle(calView, calRangeFrom, calRangeTo),
    [calView, calRangeFrom, calRangeTo],
  );

  const agendaTitle = useMemo(() => {
    if (agendaMode === "period") return formatDateRangeLabel(periodFrom, periodTo);
    return agendaDate ? formatShortDate(agendaDate) : "Date";
  }, [agendaMode, agendaDate, periodFrom, periodTo]);

  // ── Grouped for period mode ──
  const groupedAgenda = useMemo(() => {
    if (agendaMode !== "period") return null;
    const events = agendaListData?.list ?? [];
    const groups: Record<string, CalendarEvent[]> = {};
    for (const e of events) {
      const d = e.start_at ? toYMD(new Date(e.start_at)) : "unknown";
      if (!groups[d]) groups[d] = [];
      groups[d].push(e);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [agendaMode, agendaListData?.list]);

  // ── Agenda pagination ──
  const agendaList = agendaListData?.list ?? [];
  const totalEvents = agendaListData?.pagination?.total ?? 0;
  const totalPages = agendaListData?.pagination?.last_page ?? 1;
  const fromEntry = totalEvents === 0 ? 0 : (agendaPage - 1) * agendaLimit + 1;
  const toEntry = Math.min(agendaPage * agendaLimit, totalEvents);

  // ── FullCalendar handlers ──
  const handleDatesSet = (info: DatesSetArg) => {
    setCalRangeFrom(toYMD(info.start));
    const endDate = new Date(info.end);
    endDate.setDate(endDate.getDate() - 1);
    setCalRangeTo(toYMD(endDate));
  };

  // Sync FullCalendar view when isMobile changes (e.g. resize)
  useEffect(() => {
    if (!calRef.current) return;
    calRef.current
      .getApi()
      .changeView(effectiveCalView === "week" ? "timeGridWeek" : "timeGridDay");
  }, [effectiveCalView]);

  const handleCalViewChange = (view: "day" | "week") => {
    setCalView(view);
    if (!isMobile && calRef.current)
      calRef.current
        .getApi()
        .changeView(view === "week" ? "timeGridWeek" : "timeGridDay");
  };

  const handleEventClick = (info: EventClickArg) =>
    openEditModal(parseInt(info.event.id, 10));

  const handleDateClick = (info: { date: Date; dateStr: string }) => {
    const dateOnly = info.dateStr.split("T")[0];
    const timeOnly = info.dateStr.includes("T")
      ? info.dateStr.split("T")[1].substring(0, 5)
      : undefined;
    openCreateModal(dateOnly, timeOnly);
  };

  // ── Modal helpers ──
  const openCreateModal = (date?: string, time?: string) => {
    setEditEventId(null);
    setModalDefaultDate(date);
    setModalDefaultTime(time);
    setFormKey((k) => k + 1);
    setEventModalOpen(true);
  };

  const openEditModal = (id: number) => {
    setEditEventId(id);
    setModalDefaultDate(undefined);
    setModalDefaultTime(undefined);
    setFormKey((k) => k + 1);
    setEventModalOpen(true);
  };

  const closeEventModal = () => {
    setEventModalOpen(false);
    setEditEventId(null);
  };

  // ── Save / delete ──
  const handleSave = (formData: EventFormSaveData) => {
    const payload = {
      title: formData.title,
      type: "default",
      description: formData.description || null,
      start_at: toApiUtcDatetime(formData.date, formData.start_time),
      end_at: toApiUtcDatetime(formData.date, formData.end_time),
      profiles: formData.profiles,
      users: formData.users,
      metrics: formData.metrics,
      workout_id: formData.workout_id,
    };
    if (editEventId != null) {
      updateMutation.mutate(
        { id: editEventId, ...payload },
        { onSuccess: closeEventModal },
      );
    } else {
      createMutation.mutate(payload, { onSuccess: closeEventModal });
    }
  };

  const handleDeleteConfirm = () => {
    deleteMutation.mutate(deleteIds, {
      onSuccess: () => {
        setDeleteModalOpen(false);
        setDeleteIds([]);
      },
    });
  };

  // ─── Filter dropdown label / active ──────────────────────────────────────────
  const filterLabel = tab === "calendar" ? calendarTitle || "Date" : agendaTitle;

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* ── Row 1: Tabs + Create Event ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 lg:px-6">
        {/* Pill tabs */}
        <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
          {(["calendar", "agenda"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-all duration-200",
                tab === t
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                  : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Create Event */}
        <button
          type="button"
          onClick={() => openCreateModal(toYMD(new Date()), undefined)}
          className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {/* ── Row 2: Filters ── */}
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-white px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2">
          {/* Date filter button (portal dropdown – tasks page style) */}
          <div className="relative" ref={filterBtnRef}>
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100"
            >
              <Filter className="h-4 w-4 shrink-0" />
              <span className="max-w-48 truncate">{filterLabel}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${filterOpen ? "rotate-180" : ""}`}
              />
            </button>
            {filterOpen && (
              <div
                role="dialog"
                aria-label="Date filter"
                className="absolute left-0 top-full z-50 mt-2 min-w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
              >
                <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {tab === "calendar" || agendaMode === "day" ? "Date" : "Date range"}
                  </p>
                  {tab === "agenda" && agendaMode !== "day" && (
                    <p className="mt-0.5 text-xs text-slate-400">
                      Show events within this range
                    </p>
                  )}
                </div>

                <div className="space-y-3 p-3">
                  {/* Calendar tab: single date to navigate FullCalendar */}
                  {tab === "calendar" && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Navigate to date
                      </label>
                      <input
                        type="date"
                        value={calDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCalDate(val);
                          if (val && calRef.current)
                            calRef.current.getApi().gotoDate(val);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  )}

                  {/* Agenda day mode: single date */}
                  {tab === "agenda" && agendaMode === "day" && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Date
                      </label>
                      <input
                        type="date"
                        value={agendaDate}
                        onChange={(e) => {
                          setAgendaDate(e.target.value);
                          setAgendaPage(1);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  )}

                  {/* Agenda period mode: from + to (tasks page style) */}
                  {tab === "agenda" && agendaMode === "period" && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          From
                        </label>
                        <input
                          type="date"
                          value={periodFrom}
                          onChange={(e) => {
                            setPeriodFrom(e.target.value);
                            setAgendaPage(1);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          To
                        </label>
                        <input
                          type="date"
                          value={periodTo}
                          onChange={(e) => {
                            setPeriodTo(e.target.value);
                            setAgendaPage(1);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="border-t border-slate-100 px-2 py-2">
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Today button (calendar tab only) */}
          {tab === "calendar" && (
            <button
              type="button"
              onClick={() => {
                const t = toYMD(new Date());
                setCalDate(t);
                calRef.current?.getApi().today();
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-100"
            >
              Today
            </button>
          )}

          {/* Today button (agenda day mode) */}
          {tab === "agenda" && agendaMode === "day" && (
            <button
              type="button"
              onClick={() => {
                setAgendaDate(toYMD(new Date()));
                setAgendaPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-100"
            >
              Today
            </button>
          )}
        </div>

        {/* Right side: view toggle + per-page */}
        <div className="flex items-center gap-3 sm:ml-auto">
          {/* Day/Week toggle (desktop only — mobile is always day view) */}
          {tab === "calendar" && !isMobile && (
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(["day", "week"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleCalViewChange(v)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-all duration-200",
                    calView === v
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                      : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          )}

          {/* Day/Period toggle */}
          {tab === "agenda" && (
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(["day", "period"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setAgendaMode(m);
                    setAgendaPage(1);
                    setFilterOpen(false);
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition-all duration-200",
                    agendaMode === m
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                      : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          {/* List/Grid toggle (agenda only, desktop) */}
          {tab === "agenda" && (
            <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
              <button
                type="button"
                title="Table view"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Grid view"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Per-page (agenda day only) */}
          {tab === "agenda" && agendaMode === "day" && (
            <select
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              value={agendaLimit}
              onChange={(e) => {
                setAgendaLimit(Number(e.target.value));
                setAgendaPage(1);
              }}
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* CALENDAR TAB                                               */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {tab === "calendar" && (
        <div className="min-h-100 flex-1 overflow-auto px-4 pb-4 pt-2 lg:px-6">
          <FullCalendar
            ref={calRef}
            plugins={[timeGridPlugin, interactionPlugin]}
            initialView={effectiveCalView === "week" ? "timeGridWeek" : "timeGridDay"}
            headerToolbar={false}
            events={fcEvents}
            datesSet={handleDatesSet}
            eventClick={handleEventClick}
            dateClick={handleDateClick}
            scrollTime="08:00:00"
            allDaySlot={false}
            height="auto"
            slotDuration="01:00:00"
            slotLabelInterval="01:00:00"
            slotLabelFormat={{ hour: "numeric", minute: "2-digit", hour12: true }}
            nowIndicator
            editable={false}
            selectable={false}
          />
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* AGENDA TAB                                                 */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {tab === "agenda" && (
        <div className="min-h-100 flex-1">
          {/* Loading */}
          {agendaLoading ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
              <div className="relative">
                <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
              <p className="animate-pulse text-sm font-medium text-slate-500">
                Loading events...
              </p>
            </div>
          ) : agendaMode === "day" ? (
            /* ── Day mode ── */
            <>
              {agendaList.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                  <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                    <CalendarDays className="h-10 w-10 text-slate-300" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">
                      No events
                    </h3>
                    <p className="text-sm text-slate-500">
                      No events scheduled for this date.
                    </p>
                  </div>
                </div>
              ) : effectiveViewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {agendaList.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onEdit={openEditModal}
                      onComplete={(id) => completeMutation.mutate([id])}
                      onDelete={(id) => {
                        setDeleteIds([id]);
                        setDeleteModalOpen(true);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {[
                          "Event Name",
                          "Start Time",
                          "End Time",
                          "Profile",
                          "User",
                          "Status",
                        ].map((col) => (
                          <th
                            key={col}
                            className="px-6 py-4 font-semibold text-slate-600"
                          >
                            {col}
                          </th>
                        ))}
                        <th className="px-6 py-4 pr-6 text-right font-semibold text-slate-600">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {agendaList.map((event) => (
                        <tr
                          key={event.id}
                          className="group transition-all hover:bg-blue-50/30"
                        >
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => openEditModal(event.id)}
                              className="text-left font-medium text-slate-900 hover:text-blue-600"
                            >
                              {event.title}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {formatDisplayTime(event.start_at)}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {formatDisplayTime(event.end_at)}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {getPersonName(event.profiles)}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {getPersonName(event.users)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${event.is_completed ? "bg-emerald-100 text-emerald-600" : "bg-blue-100 text-blue-600"}`}
                            >
                              {event.is_completed ? "Completed" : "Scheduled"}
                            </span>
                          </td>
                          <td className="px-6 py-4 pr-6 text-right">
                            <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                              {!event.is_completed && (
                                <button
                                  type="button"
                                  title="Mark as complete"
                                  onClick={() => completeMutation.mutate([event.id])}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => openEditModal(event.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete"
                                onClick={() => {
                                  setDeleteIds([event.id]);
                                  setDeleteModalOpen(true);
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {totalEvents > 0 && (
                <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
                  <p className="text-sm text-slate-500">
                    Showing{" "}
                    <span className="font-medium text-slate-900">{fromEntry}</span> to{" "}
                    <span className="font-medium text-slate-900">{toEntry}</span> of{" "}
                    <span className="font-medium text-slate-900">{totalEvents}</span>{" "}
                    results
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={agendaPage <= 1}
                      onClick={() => agendaPage > 1 && setAgendaPage((p) => p - 1)}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    <button
                      disabled={agendaPage >= totalPages}
                      onClick={() =>
                        agendaPage < totalPages && setAgendaPage((p) => p + 1)
                      }
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* ── Period mode ── */
            <>
              {!groupedAgenda || groupedAgenda.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                  <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                    <CalendarDays className="h-10 w-10 text-slate-300" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">
                      No events
                    </h3>
                    <p className="text-sm text-slate-500">
                      No events found in this period.
                    </p>
                  </div>
                </div>
              ) : effectiveViewMode === "grid" ? (
                <div className="space-y-6 p-4">
                  {groupedAgenda.map(([dateStr, events]) => (
                    <div key={dateStr}>
                      <p className="mb-3 text-sm font-semibold text-slate-700">
                        {getDayLabel(dateStr)}
                      </p>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {events.map((event) => (
                          <EventCard
                            key={event.id}
                            event={event}
                            onEdit={openEditModal}
                            onComplete={(id) => completeMutation.mutate([id])}
                            onDelete={(id) => {
                              setDeleteIds([id]);
                              setDeleteModalOpen(true);
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {[
                          "Event Name",
                          "Start Time",
                          "End Time",
                          "Profile",
                          "User",
                          "Status",
                        ].map((col) => (
                          <th
                            key={col}
                            className="px-6 py-4 font-semibold text-slate-600"
                          >
                            {col}
                          </th>
                        ))}
                        <th className="px-6 py-4 pr-6 text-right font-semibold text-slate-600">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    {groupedAgenda.map(([dateStr, events]) => (
                      <tbody
                        key={dateStr}
                        className="divide-y divide-slate-100 bg-white"
                      >
                        <tr className="border-y border-slate-100 bg-slate-50/70">
                          <td
                            colSpan={7}
                            className="px-6 py-2.5 text-sm font-semibold text-slate-700"
                          >
                            {getDayLabel(dateStr)}
                          </td>
                        </tr>
                        {events.map((event) => (
                          <tr
                            key={event.id}
                            className="group transition-all hover:bg-blue-50/30"
                          >
                            <td className="px-6 py-4">
                              <button
                                type="button"
                                onClick={() => openEditModal(event.id)}
                                className="text-left font-medium text-slate-900 hover:text-blue-600"
                              >
                                {event.title}
                              </button>
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                              {formatDisplayTime(event.start_at)}
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                              {formatDisplayTime(event.end_at)}
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                              {getPersonName(event.profiles)}
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                              {getPersonName(event.users)}
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${event.is_completed ? "bg-emerald-100 text-emerald-600" : "bg-blue-100 text-blue-600"}`}
                              >
                                {event.is_completed ? "Completed" : "Scheduled"}
                              </span>
                            </td>
                            <td className="px-6 py-4 pr-6 text-right">
                              <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                                {!event.is_completed && (
                                  <button
                                    type="button"
                                    title="Mark as complete"
                                    onClick={() => completeMutation.mutate([event.id])}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                                  >
                                    <Check className="h-4 w-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  title="Edit"
                                  onClick={() => openEditModal(event.id)}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete"
                                  onClick={() => {
                                    setDeleteIds([event.id]);
                                    setDeleteModalOpen(true);
                                  }}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    ))}
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Event Modal ── */}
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
                {editEventId ? (
                  <Pencil className="h-5 w-5" />
                ) : (
                  <Plus className="h-5 w-5" />
                )}
              </div>
              <div>
                <ResponsiveModalTitle>
                  {editEventId ? "Edit Event" : "Create Event"}
                </ResponsiveModalTitle>
                <ResponsiveModalDescription>
                  {editEventId ? "Update the event details." : "Schedule a new event."}
                </ResponsiveModalDescription>
              </div>
            </div>
          </ResponsiveModalHeader>
          {editEventId && editLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="relative">
                <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
            </div>
          ) : (
            <EventForm
              key={formKey}
              event={editEventId ? editEventData : null}
              defaultDate={modalDefaultDate}
              defaultTime={modalDefaultTime}
              userOptions={userOptions}
              profileOptions={profileOptions}
              lockedProfileId={profileId ? parseInt(String(profileId), 10) : null}
              metricOptions={metricOptions}
              workoutOptions={workoutOptions}
              onSave={handleSave}
              onClose={closeEventModal}
              isSaving={createMutation.isPending || updateMutation.isPending}
            />
          )}
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* ── Delete Modal ── */}
      <ResponsiveModal open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete Event?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Delete this event? This cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
