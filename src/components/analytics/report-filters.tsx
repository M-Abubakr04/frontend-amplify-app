"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAccountAnalyticsMetrics } from "@/hooks/use-analytics";
import { useForms } from "@/hooks/use-forms";
import { useGroupsList } from "@/hooks/use-groups";
import { useUsersList } from "@/hooks/use-users";
import {
  REPORT_FILTER_AGE_OPTIONS,
  REPORT_FILTER_GENDER_OPTIONS,
  type ReportFiltersProps,
  type ReportFilterState,
} from "@/types/analytics";
import { TasksOpenFilter } from "@/types/dashboard";
import { ChevronDown, Filter } from "lucide-react";
import { formatDateRangeLabel } from "@/lib/date-utils";
import { REPORT_FILTERS_SELECT_CLASS } from "@/helpers/analytics-ui";
import { ReportFilterField } from "@/components/analytics/report-filter-field";

export function ReportFilters({ reportType, filters, onChange }: ReportFiltersProps) {
  const { data: metricsData } = useAccountAnalyticsMetrics();
  const { data: formsData } = useForms({ perPage: 100 });
  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();

  const metrics = (metricsData?.data ?? []).filter(
    (m) => m.pseudonym !== "progress_photo",
  );
  const forms = formsData?.forms ?? [];
  const groups = groupsData?.data ?? [];
  const users = useMemo(() => usersData?.data ?? [], [usersData?.data]);
  const [openFilter, setOpenFilter] = useState<TasksOpenFilter>(null);
  const dateRangeFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openFilter) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const activeEl = dateRangeFilterRef.current;
      if (activeEl?.contains(target)) return;
      setOpenFilter(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openFilter]);

  const visibleUsers = useMemo(() => {
    const gidStr = filters.group_id;
    if (!gidStr) return users;
    const gid = Number(gidStr);
    if (!Number.isInteger(gid)) return users;
    return users.filter((u) => (u.groups ?? []).includes(gid));
  }, [users, filters.group_id]);

  useEffect(() => {
    if (!filters.group_id || !filters.user_id) return;
    const gid = Number(filters.group_id);
    const uid = Number(filters.user_id);
    if (!Number.isInteger(gid) || !Number.isInteger(uid)) return;
    const u = users.find((x) => x.id === uid);
    if (u && (u.groups ?? []).includes(gid)) return;
    const snapshot = filters;
    const t = window.setTimeout(() => onChange({ ...snapshot, user_id: "" }), 0);
    return () => window.clearTimeout(t);
  }, [filters, users, onChange]);

  // filters is an array — build a lookup map
  const filterList = Array.isArray(reportType.filters) ? reportType.filters : [];
  const filterMap = Object.fromEntries(filterList.map((f) => [f.key, f]));
  const hasFilter = (key: string) => key in filterMap;

  function set<K extends keyof ReportFilterState>(key: K, value: ReportFilterState[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      {/* Metric */}
      {hasFilter("metric_id") && (
        <ReportFilterField label={filterMap.metric_id?.label ?? "Metric"}>
          <select
            value={filters.metric_id}
            onChange={(e) => set("metric_id", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select Metric</option>
            {metrics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.metric}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Age from */}
      {hasFilter("age_from") && (
        <ReportFilterField label={filterMap.age_from?.label ?? "Age from"}>
          <select
            value={filters.age_from}
            onChange={(e) => set("age_from", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select</option>
            {REPORT_FILTER_AGE_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Age to */}
      {hasFilter("age_to") && (
        <ReportFilterField label={filterMap.age_to?.label ?? "Age to"}>
          <select
            value={filters.age_to}
            onChange={(e) => set("age_to", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select</option>
            {REPORT_FILTER_AGE_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Gender/Sex */}
      {hasFilter("gender") && (
        <ReportFilterField label={filterMap.gender?.label ?? "Sex"}>
          <select
            value={filters.gender}
            onChange={(e) => set("gender", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select a sex</option>
            {REPORT_FILTER_GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {(hasFilter("date_start") || hasFilter("date_end")) && (
        <ReportFilterField label={"Date"}>
          <div className="relative" ref={dateRangeFilterRef}>
            <button
              type="button"
              onClick={() =>
                setOpenFilter((o: TasksOpenFilter) => (o === "date" ? null : "date"))
              }
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100"
            >
              <Filter className="h-4 w-4 shrink-0" />
              <span className="max-w-[180px] truncate">
                {formatDateRangeLabel(filters.date_start, filters.date_end)}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${openFilter === "date" ? "rotate-180" : ""}`}
              />
            </button>

            {openFilter === "date" && (
              <div
                role="dialog"
                aria-label="Filter by date"
                className="absolute left-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
              >
                <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Date range
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Show reports within this range
                  </p>
                </div>

                <div className="space-y-3 p-3">
                  {hasFilter("date_start") && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        {filterMap.date_start?.label ?? "From"}
                      </label>
                      <input
                        type="date"
                        value={filters.date_start}
                        onChange={(e) => set("date_start", e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  )}

                  {hasFilter("date_end") && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        {filterMap.date_end?.label ?? "To"}
                      </label>
                      <input
                        type="date"
                        value={filters.date_end}
                        onChange={(e) => set("date_end", e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 px-2 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      set("date_start", "");
                      set("date_end", "");
                    }}
                    className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                  >
                    Clear filter
                  </button>
                </div>
              </div>
            )}
          </div>
        </ReportFilterField>
      )}

      {/* Event type */}
      {hasFilter("event_type") && (
        <ReportFilterField label={filterMap.event_type?.label ?? "Event type"}>
          <select
            value={filters.event_type}
            onChange={(e) => set("event_type", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">All event types</option>
            {(Array.isArray(filterMap.event_type?.options)
              ? filterMap.event_type!.options
              : []
            ).map((opt) => (
              <option key={String(opt)} value={String(opt)}>
                {String(opt)}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Task type */}
      {hasFilter("task_type") && (
        <ReportFilterField label={filterMap.task_type?.label ?? "Task type"}>
          <select
            value={filters.task_type}
            onChange={(e) => set("task_type", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">All task types</option>
            {(Array.isArray(filterMap.task_type?.options)
              ? filterMap.task_type!.options
              : []
            ).map((opt) => (
              <option key={String(opt)} value={String(opt)}>
                {String(opt)}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Forms */}
      {hasFilter("forms") && (
        <ReportFilterField label={filterMap.forms?.label ?? "Forms"}>
          <select
            multiple
            value={filters.forms.map(String)}
            onChange={(e) => {
              const selected = Array.from(e.target.selectedOptions, (o) =>
                Number(o.value),
              );
              set("forms", selected);
            }}
            className={`${REPORT_FILTERS_SELECT_CLASS} min-h-18`}
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* Group */}
      {hasFilter("groups") && (
        <ReportFilterField label={filterMap.groups?.label ?? "Group"}>
          <select
            value={filters.group_id}
            onChange={(e) => {
              const nextGroupId = e.target.value;
              let nextUserId = filters.user_id;
              if (nextGroupId && filters.user_id) {
                const gid = Number(nextGroupId);
                const uid = Number(filters.user_id);
                if (Number.isInteger(gid) && Number.isInteger(uid)) {
                  const u = users.find((x) => x.id === uid);
                  if (!u || !(u.groups ?? []).includes(gid)) {
                    nextUserId = "";
                  }
                }
              }
              onChange({ ...filters, group_id: nextGroupId, user_id: nextUserId });
            }}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select group</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}

      {/* User */}
      {hasFilter("users") && (
        <ReportFilterField label={filterMap.users?.label ?? "User"}>
          <select
            value={filters.user_id}
            onChange={(e) => set("user_id", e.target.value)}
            className={REPORT_FILTERS_SELECT_CLASS}
          >
            <option value="">Select user</option>
            {visibleUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {`${u.first_name} ${u.last_name}`.trim() || u.email || `#${u.id}`}
              </option>
            ))}
          </select>
        </ReportFilterField>
      )}
    </div>
  );
}
