"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Filter,
  Inbox,
  LayoutGrid as GridIcon,
  List as ListIcon,
  Search,
} from "lucide-react";

import { SalesDataFetchError } from "@/components/sales/sales-data-fetch-error";
import { SalesFieldEditModal } from "@/components/sales/sales-field-edit-modal";
import { SalesPipelineGrid } from "@/components/sales/sales-pipeline-grid";
import { SalesPipelineKanban } from "@/components/sales/sales-pipeline-kanban";
import { SalesPageHeader } from "@/components/sales/sales-page-header";
import { SalesPipelineTable } from "@/components/sales/sales-pipeline-table";
import { SalesTotalsSummary } from "@/components/sales/sales-totals-summary";
import { FilterDropdown } from "@/components/ui/filter-dropdown";
import {
  useSalesLeadsList,
  useSalesLeadsTotals,
  useSalesOpportunitiesList,
  useSalesOpportunitiesTotals,
  useSalesPatchOpportunityPackage,
  useSalesPatchProfileNotes,
  useSalesPatchSessionGoal,
  useSalesSessionsList,
  useSalesSessionsTotals,
} from "@/hooks/use-sales";
import { useGroupsList } from "@/hooks/use-groups";
import { useOnlineStatus } from "@/lib/online-status";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { toYMD } from "@/helpers/calendar";
import { SALES_NOTES_TABLE_TYPE, SALES_SESSION_TABLE_STATUS } from "@/helpers/sales";
import { formatDateRangeLabel } from "@/lib/date-utils";
import {
  SALES_LIST_SORT_INITIAL,
  type SalesListSortState,
  type SalesPipelineEditTarget,
  type SalesPipelineListParams,
  type SalesPipelinePageProps,
  type SalesPipelineViewMode,
} from "@/types/sales";
import {
  salesProfileIdFromTableRow,
  salesStaffIdFromTableRow,
} from "@/helpers/sales-format";
import { useUser } from "@/hooks/use-user";
import { useUsersList } from "@/hooks/use-users";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function SalesPipelinePage({
  kind,
  title,
  description,
  showProfileStatusTabs,
}: SalesPipelinePageProps) {
  const { online } = useOnlineStatus();
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<SalesPipelineViewMode>(() =>
    kind === "leads" ? "kanban" : "list",
  );
  const effectiveViewMode: SalesPipelineViewMode = isMobile ? "grid" : viewMode;
  const { data: userRes } = useUser();
  const role = String(userRes?.data?.roles ?? "");
  const userId = userRes?.data?.id;

  const { data: groupsRes, isLoading: groupsLoading } = useGroupsList();
  const groups = useMemo(() => groupsRes?.data ?? [], [groupsRes?.data]);
  const { data: usersRes } = useUsersList();
  const staffUsers = useMemo(() => {
    const all = usersRes?.data ?? [];
    return all.filter((u) => (u.role ?? u.type) === "staff");
  }, [usersRes?.data]);

  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return toYMD(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [endDate, setEndDate] = useState(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return toYMD(end);
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const filterBtnRef = useRef<HTMLDivElement>(null);
  /** `[0]` = all groups (sent to API as empty `group` array). */
  const [groupIds, setGroupIds] = useState<number[]>([0]);
  const [staffIds, setStaffIds] = useState<number[]>([0]);
  const [profileTab, setProfileTab] = useState<number>(
    SALES_SESSION_TABLE_STATUS.ACTIVE,
  );
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [listSort, setListSort] = useState<SalesListSortState>(SALES_LIST_SORT_INITIAL);

  const [edit, setEdit] = useState<SalesPipelineEditTarget | null>(null);
  const [fieldModalOpen, setFieldModalOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (role !== "staff" || userId == null) return;
    if (staffIds.length !== 1 || staffIds[0] !== 0) return;
    startTransition(() => setStaffIds([userId]));
  }, [role, userId, staffIds]);

  useEffect(() => {
    if (!filterOpen) return;
    const handle = (e: MouseEvent) => {
      if (filterBtnRef.current?.contains(e.target as Node)) return;
      setFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [filterOpen]);

  const dateRangeLabel = useMemo(
    () => formatDateRangeLabel(startDate, endDate),
    [startDate, endDate],
  );

  const isValidDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const datesValid = isValidDate(startDate) && isValidDate(endDate);

  /** Pipeline list + PATCH bodies use `YYYY-MM-DD` bounds (legacy sales API). */
  const apiDateRange = useMemo(() => {
    if (!datesValid) return { start_date: "", end_date: "" };
    return { start_date: startDate, end_date: endDate };
  }, [startDate, endDate, datesValid]);

  const dateRangeDescription =
    kind === "leads"
      ? "Show leads within this range"
      : kind === "sessions"
        ? "Show sessions within this range"
        : "Show opportunities within this range";

  const apiGroupIds = useMemo(() => groupIds.filter((id) => id !== 0), [groupIds]);
  const apiStaffIds = useMemo(() => staffIds.filter((id) => id !== 0), [staffIds]);

  const handleSort = useCallback((field: string) => {
    setListSort((prev) => {
      if (prev.field === field) {
        return {
          field,
          direction: prev.direction === "asc" ? "desc" : "asc",
        };
      }
      return { field, direction: "asc" };
    });
    setPage(1);
  }, []);

  const listParams: SalesPipelineListParams = useMemo(() => {
    const base: SalesPipelineListParams = {
      page,
      per_page: perPage,
      start_date: apiDateRange.start_date,
      end_date: apiDateRange.end_date,
      group: apiGroupIds,
      staff: apiStaffIds,
      search: debouncedSearch,
      sort_field: listSort.field,
      sort_direction: listSort.field ? listSort.direction : "",
    };
    if (kind === "leads") {
      return { ...base, profile_status: [SALES_SESSION_TABLE_STATUS.ACTIVE] };
    }
    if (kind === "sessions") {
      if (profileTab === SALES_SESSION_TABLE_STATUS.ALL) return { ...base };
      return { ...base, profile_status: [profileTab] };
    }
    return { ...base };
  }, [
    page,
    perPage,
    apiDateRange.start_date,
    apiDateRange.end_date,
    apiGroupIds,
    apiStaffIds,
    debouncedSearch,
    listSort.field,
    listSort.direction,
    kind,
    profileTab,
  ]);

  const enabled = online && !groupsLoading && datesValid;

  const leadsList = useSalesLeadsList(listParams, {
    enabled: enabled && kind === "leads",
  });
  const leadsTotals = useSalesLeadsTotals(listParams, {
    enabled: enabled && kind === "leads",
  });

  const sessionsList = useSalesSessionsList(listParams, {
    enabled: enabled && kind === "sessions",
  });
  const sessionsTotals = useSalesSessionsTotals(listParams, {
    enabled: enabled && kind === "sessions",
  });

  const oppsList = useSalesOpportunitiesList(listParams, {
    enabled: enabled && kind === "opportunities",
  });
  const oppsTotals = useSalesOpportunitiesTotals(listParams, {
    enabled: enabled && kind === "opportunities",
  });

  const listQuery =
    kind === "leads" ? leadsList : kind === "sessions" ? sessionsList : oppsList;
  const totalsQuery =
    kind === "leads" ? leadsTotals : kind === "sessions" ? sessionsTotals : oppsTotals;

  const rows = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const total = meta?.total ?? 0;
  const lastPage = Math.max(1, meta?.last_page ?? 1);
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const notesMutation = useSalesPatchProfileNotes();
  const sessionGoalMutation = useSalesPatchSessionGoal();
  const oppPackageMutation = useSalesPatchOpportunityPackage();

  const handleSaveField = useCallback(
    (value: string) => {
      if (!edit) return;
      const profileId = salesProfileIdFromTableRow(edit.row);
      const staffId = salesStaffIdFromTableRow(edit.row);
      if (profileId == null) return;

      if (edit.kind === "note") {
        const type =
          kind === "leads"
            ? SALES_NOTES_TABLE_TYPE.LEADS
            : kind === "sessions"
              ? SALES_NOTES_TABLE_TYPE.SESSION
              : SALES_NOTES_TABLE_TYPE.OPPORTUNITIES;
        notesMutation.mutate(
          {
            profileId,
            body: {
              ...apiDateRange,
              text: value,
              user_id: staffId,
              type,
            },
          },
          {
            onSuccess: () => {
              setFieldModalOpen(false);
              setEdit(null);
            },
          },
        );
        return;
      }

      if (edit.kind === "number") {
        if (kind === "sessions" && edit.field === "sessions_goal") {
          sessionGoalMutation.mutate(
            {
              profileId,
              body: {
                ...apiDateRange,
                value: Number(value),
                user_id: staffId,
              },
            },
            {
              onSuccess: () => {
                setFieldModalOpen(false);
                setEdit(null);
              },
            },
          );
          return;
        }
        if (kind === "opportunities" && edit.field === "exp_package_amount") {
          oppPackageMutation.mutate(
            {
              profileId,
              body: {
                ...apiDateRange,
                package_amount: Number(value),
                user_id: staffId,
              },
            },
            {
              onSuccess: () => {
                setFieldModalOpen(false);
                setEdit(null);
              },
            },
          );
        }
      }
    },
    [edit, kind, apiDateRange, notesMutation, sessionGoalMutation, oppPackageMutation],
  );

  const groupOptions = useMemo(
    () => [
      { id: 0, label: "All groups" },
      ...groups.map((g) => ({ id: g.id, label: g.name })),
    ],
    [groups],
  );

  const usersForStaffFilter = useMemo(() => {
    const selectedRealGroups = apiGroupIds;
    if (selectedRealGroups.length === 0) return staffUsers;
    return staffUsers.filter((u) =>
      (u.groups ?? []).some((gid) => selectedRealGroups.includes(gid)),
    );
  }, [apiGroupIds, staffUsers]);

  const staffOptions = useMemo(
    () => [
      { id: 0, label: "All users" },
      ...usersForStaffFilter.map((u) => ({
        id: u.id,
        label: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email,
      })),
    ],
    [usersForStaffFilter],
  );

  const tableLoading = enabled && (listQuery.isLoading || listQuery.isFetching);

  const listFetchErrorTitle =
    kind === "leads"
      ? "Unable to load leads"
      : kind === "sessions"
        ? "Unable to load sessions"
        : "Unable to load opportunities";

  const showListFetchError =
    online && !groupsLoading && datesValid && listQuery.isError;

  const saving =
    notesMutation.isPending ||
    sessionGoalMutation.isPending ||
    oppPackageMutation.isPending;

  const initialModalValue = useMemo(() => {
    if (!edit) return "";
    const raw = edit.row[edit.field];
    if (edit.kind === "note") {
      if (raw && typeof raw === "object" && "text" in raw) {
        return String((raw as { text?: string }).text ?? "");
      }
      return typeof raw === "string" ? raw : "";
    }
    if (raw == null || raw === "") return "";
    return String(raw);
  }, [edit]);

  const modalDescription = useMemo(() => {
    if (!edit) return undefined;
    if (edit.kind === "note") {
      if (kind === "leads") {
        return "Updates the lead note on this profile. Stay online while saving so the change reaches your GMS.";
      }
      if (kind === "sessions") {
        return "Updates session notes for the selected month and filters.";
      }
      return "Updates opportunity notes for the selected month and filters.";
    }
    if (edit.field === "sessions_goal") {
      return "Session goal for the selected date range. Enter a whole number.";
    }
    if (edit.field === "exp_package_amount") {
      return "Expected package amount (USD) for this opportunity row.";
    }
    return undefined;
  }, [edit, kind]);

  const canPrev = page > 1;
  const canNext = page < lastPage;

  return (
    <>
      <SalesPageHeader title={title} description={description} />

      {!online && (
        <div className="mb-6 flex gap-3 rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          <p>Sales lists require a network connection.</p>
        </div>
      )}

      <SalesTotalsSummary
        items={totalsQuery.data ?? []}
        isLoading={!!totalsQuery.isFetching}
      />

      <div className="relative z-10 flex flex-1 flex-col py-6">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
              {showProfileStatusTabs ? (
                <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 [-webkit-overflow-scrolling:touch]">
                  {(
                    [
                      { id: SALES_SESSION_TABLE_STATUS.ACTIVE, label: "Active" },
                      { id: SALES_SESSION_TABLE_STATUS.ARCHIVED, label: "Archived" },
                      { id: SALES_SESSION_TABLE_STATUS.ALL, label: "All" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setProfileTab(tab.id);
                        setPage(1);
                      }}
                      className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                        profileTab === tab.id
                          ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                          : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <FilterDropdown
                  portalId="sales-groups"
                  label="Groups"
                  options={groupOptions}
                  selected={groupIds}
                  exclusiveAllOptionId={0}
                  onChange={(ids) => {
                    setGroupIds(ids.length ? ids : [0]);
                    setStaffIds([0]);
                    setPage(1);
                  }}
                />
                <FilterDropdown
                  portalId="sales-staff"
                  label="Users"
                  options={staffOptions}
                  selected={staffIds}
                  exclusiveAllOptionId={0}
                  onChange={(ids) => {
                    setStaffIds(ids.length ? ids : [0]);
                    setPage(1);
                  }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:shrink-0">
              <div className="relative" ref={filterBtnRef}>
                <button
                  type="button"
                  onClick={() => setFilterOpen((o) => !o)}
                  disabled={!online}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span className="max-w-56 truncate">{dateRangeLabel}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${filterOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {filterOpen && (
                  <div
                    role="dialog"
                    aria-label="Date range filter"
                    className="absolute left-0 top-full z-50 mt-2 min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
                  >
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Date range
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {dateRangeDescription}
                      </p>
                    </div>
                    <div className="space-y-3 p-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500">
                          From
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            setPage(1);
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
                          value={endDate}
                          onChange={(e) => {
                            setEndDate(e.target.value);
                            setPage(1);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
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
              <div className="relative min-w-[200px] max-w-md flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  disabled={!online}
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <div className="hidden h-8 w-px bg-slate-200 md:block" />
                <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-lg p-1.5 transition-all ${
                      viewMode === "list"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Table view"
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`rounded-lg p-1.5 transition-all ${
                      viewMode === "grid"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Grid view"
                  >
                    <GridIcon className="h-4 w-4" />
                  </button>
                  {kind === "leads" ? (
                    <button
                      type="button"
                      onClick={() => setViewMode("kanban")}
                      className={`rounded-lg p-1.5 transition-all ${
                        viewMode === "kanban"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                      title="Kanban view"
                    >
                      <Columns3 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  disabled={!online}
                >
                  {PER_PAGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="min-h-[400px] flex-1">
            {groupsLoading ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading…
                </p>
              </div>
            ) : showListFetchError ? (
              <SalesDataFetchError
                title={listFetchErrorTitle}
                onRetry={() => listQuery.refetch()}
              />
            ) : tableLoading && !listQuery.isError ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading…
                </p>
              </div>
            ) : online && !listQuery.isError && rows.length === 0 ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Inbox className="h-10 w-10 text-slate-300" aria-hidden />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">No data</h3>
                  <p className="mx-auto max-w-md text-sm text-slate-500">
                    Adjust the date range, group, or staff filters, or search — the list
                    is empty for this page.
                  </p>
                </div>
              </div>
            ) : online && !listQuery.isError && rows.length > 0 ? (
              effectiveViewMode === "list" ? (
                <SalesPipelineTable
                  suppressLoadingEmpty
                  kind={kind}
                  rows={rows}
                  isLoading={false}
                  sortField={listSort.field}
                  sortDirection={listSort.direction}
                  onSort={handleSort}
                  onEditNote={(row, field, ttl) => {
                    setEdit({ kind: "note", field, title: ttl, row });
                    setFieldModalOpen(true);
                  }}
                  onEditNumber={(row, field, ttl) => {
                    setEdit({ kind: "number", field, title: ttl, row });
                    setFieldModalOpen(true);
                  }}
                />
              ) : effectiveViewMode === "kanban" && kind === "leads" ? (
                <SalesPipelineKanban
                  rows={rows}
                  onEditNote={(row, field, ttl) => {
                    setEdit({ kind: "note", field, title: ttl, row });
                    setFieldModalOpen(true);
                  }}
                />
              ) : (
                <SalesPipelineGrid
                  kind={kind}
                  rows={rows}
                  onEditNote={(row, field, ttl) => {
                    setEdit({ kind: "note", field, title: ttl, row });
                    setFieldModalOpen(true);
                  }}
                  onEditNumber={(row, field, ttl) => {
                    setEdit({ kind: "number", field, title: ttl, row });
                    setFieldModalOpen(true);
                  }}
                />
              )
            ) : null}
          </div>

          {enabled && online && !listQuery.isError && rows.length > 0 ? (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
                <span className="font-medium text-slate-900">{to}</span> of{" "}
                <span className="font-medium text-slate-900">{total}</span> results
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPrev}
                  onClick={() => canPrev && setPage((p) => p - 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  type="button"
                  disabled={!canNext}
                  onClick={() => canNext && setPage((p) => p + 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <SalesFieldEditModal
        open={fieldModalOpen}
        onOpenChange={(o) => {
          setFieldModalOpen(o);
          if (!o) setEdit(null);
        }}
        title={edit?.title ?? ""}
        description={modalDescription}
        initialValue={initialModalValue}
        fieldType={edit?.kind === "note" ? "textarea" : "number"}
        isSaving={saving}
        onSave={handleSaveField}
      />
    </>
  );
}
