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
  Filter,
  Inbox,
  LayoutGrid as GridIcon,
  List as ListIcon,
  X,
} from "lucide-react";

import { SalesDataFetchError } from "@/components/sales/sales-data-fetch-error";
import { SalesForecastGrid } from "@/components/sales/sales-forecast-grid";
import { SalesFieldEditModal } from "@/components/sales/sales-field-edit-modal";
import { SalesForecastTable } from "@/components/sales/sales-forecast-table";
import { SalesPipelineGrid } from "@/components/sales/sales-pipeline-grid";
import { SalesPipelineTable } from "@/components/sales/sales-pipeline-table";
import { SalesPageHeader } from "@/components/sales/sales-page-header";
import { FilterDropdown } from "@/components/ui/filter-dropdown";
import {
  ResponsiveModal,
  ResponsiveModalClose,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useGroupsList } from "@/hooks/use-groups";
import {
  useSalesForecasts,
  useSalesOpportunitiesList,
  useSalesPatchForecastGoal,
  useSalesPatchOpportunityPackage,
  useSalesPatchProfileNotes,
} from "@/hooks/use-sales";
import { useOnlineStatus } from "@/lib/online-status";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { SALES_NOTES_TABLE_TYPE, salesForecastApiRange } from "@/helpers/sales";
import {
  salesForecastMonthApiRange,
  salesForecastUserCellLabel,
  salesProfileIdFromTableRow,
  salesStaffIdFromTableRow,
} from "@/helpers/sales-format";
import { toYMD } from "@/helpers/calendar";
import { formatDateRangeLabel } from "@/lib/date-utils";
import {
  SALES_LIST_SORT_INITIAL,
  type SalesForecastItemSelection,
  type SalesForecastListParams,
  type SalesForecastPageGoalEditTarget,
  type SalesForecastPageProps,
  type SalesListSortState,
  type SalesPipelineEditTarget,
  type SalesPipelineListParams,
  type SalesTableRow,
  salesForecastItemSelectionKey,
} from "@/types/sales";
import type { ViewMode } from "@/types/components/common";
import { useUser } from "@/hooks/use-user";
import { useUsersList } from "@/hooks/use-users";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { toast } from "sonner";

/** Placeholder `SalesPipelineListParams` when no staff row is selected (query disabled). */
const FORECAST_DETAIL_OPPS_IDLE: SalesPipelineListParams = {
  page: 1,
  per_page: 1,
  start_date: "",
  end_date: "",
  group: [],
  staff: [],
  search: "",
  sort_field: "",
  sort_direction: "",
};

export function SalesForecastPage({ title, description }: SalesForecastPageProps) {
  const { online } = useOnlineStatus();
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const effectiveViewMode: ViewMode = isMobile ? "grid" : viewMode;
  const [oppDetailViewMode, setOppDetailViewMode] = useState<ViewMode>("list");
  const effectiveOppDetailViewMode: ViewMode = isMobile ? "grid" : oppDetailViewMode;
  const { data: userRes } = useUser();
  const role = String(userRes?.data?.roles ?? userRes?.data?.role ?? "");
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
    const end = new Date(now);
    end.setMonth(end.getMonth() + 6);
    end.setDate(0);
    return toYMD(end);
  });

  const [groupIds, setGroupIds] = useState<number[]>([0]);
  const [staffIds, setStaffIds] = useState<number[]>([0]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [listSort, setListSort] = useState<SalesListSortState>(SALES_LIST_SORT_INITIAL);
  const [edit, setEdit] = useState<SalesForecastPageGoalEditTarget | null>(null);
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [forecastDetailSelection, setForecastDetailSelection] =
    useState<SalesForecastItemSelection | null>(null);
  const [forecastDetailListKey, setForecastDetailListKey] = useState<string | null>(
    null,
  );
  const [oppEdit, setOppEdit] = useState<SalesPipelineEditTarget | null>(null);
  const [oppFieldModalOpen, setOppFieldModalOpen] = useState(false);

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

  const dateRangeLabel = useMemo(
    () => formatDateRangeLabel(startDate, endDate),
    [startDate, endDate],
  );

  useEffect(() => {
    if (role !== "staff" || userId == null) return;
    if (staffIds.length !== 1 || staffIds[0] !== 0) return;
    startTransition(() => setStaffIds([userId]));
  }, [role, userId, staffIds]);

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

  const apiGroupIds = useMemo(() => groupIds.filter((id) => id !== 0), [groupIds]);
  const apiStaffIds = useMemo(() => staffIds.filter((id) => id !== 0), [staffIds]);

  const isValidDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const datesValid = isValidDate(startDate) && isValidDate(endDate);

  const range = useMemo(() => {
    if (!datesValid) return { start_date: "", end_date: "" };
    const [sy, sm] = startDate.split("-");
    const [ey, em] = endDate.split("-");
    return salesForecastApiRange(sy, sm, ey, em);
  }, [startDate, endDate, datesValid]);

  const listParams: SalesForecastListParams = useMemo(
    () => ({
      page,
      per_page: perPage,
      start_date: range.start_date,
      end_date: range.end_date,
      group: apiGroupIds,
      staff: apiStaffIds,
      sort_field: listSort.field,
      sort_direction: listSort.field ? listSort.direction : "",
    }),
    [
      page,
      perPage,
      range.start_date,
      range.end_date,
      apiGroupIds,
      apiStaffIds,
      listSort.field,
      listSort.direction,
    ],
  );

  const forecastListKey = useMemo(
    () =>
      [
        listParams.page,
        listParams.per_page,
        listParams.start_date,
        listParams.end_date,
        listParams.group.join(","),
        listParams.staff.join(","),
        listParams.sort_field,
        listParams.sort_direction,
      ].join("|"),
    [
      listParams.page,
      listParams.per_page,
      listParams.start_date,
      listParams.end_date,
      listParams.group,
      listParams.staff,
      listParams.sort_field,
      listParams.sort_direction,
    ],
  );

  const effectiveForecastDetail =
    forecastDetailSelection && forecastDetailListKey === forecastListKey
      ? forecastDetailSelection
      : null;

  const selectedForecastKey = effectiveForecastDetail
    ? salesForecastItemSelectionKey(effectiveForecastDetail)
    : null;

  const clearForecastDetailSelection = useCallback(() => {
    setForecastDetailSelection(null);
    setForecastDetailListKey(null);
    setOppDetailViewMode("list");
  }, []);

  const handleForecastItemSelect = useCallback(
    (selection: SalesForecastItemSelection | null) => {
      if (!selection) {
        clearForecastDetailSelection();
        return;
      }
      setForecastDetailSelection(selection);
      setForecastDetailListKey(forecastListKey);
    },
    [forecastListKey, clearForecastDetailSelection],
  );

  const enabled = online && !groupsLoading && datesValid;

  const q = useSalesForecasts(listParams, { enabled });
  const forecastGoalMutation = useSalesPatchForecastGoal();
  const notesMutation = useSalesPatchProfileNotes();
  const oppPackageMutation = useSalesPatchOpportunityPackage();

  const forecastOppMonthRange = useMemo(() => {
    if (!effectiveForecastDetail?.month) return null;
    return salesForecastMonthApiRange(effectiveForecastDetail.month);
  }, [effectiveForecastDetail]);

  const forecastOppListParams: SalesPipelineListParams = useMemo(() => {
    if (!effectiveForecastDetail || !forecastOppMonthRange) {
      return FORECAST_DETAIL_OPPS_IDLE;
    }
    return {
      page: 1,
      per_page: 50,
      start_date: forecastOppMonthRange.start_date,
      end_date: forecastOppMonthRange.end_date,
      group: apiGroupIds,
      staff: [effectiveForecastDetail.item.user_id],
      search: "",
      sort_field: "",
      sort_direction: "",
    };
  }, [effectiveForecastDetail, forecastOppMonthRange, apiGroupIds]);

  const oppsDetailEnabled =
    enabled && Boolean(effectiveForecastDetail && forecastOppMonthRange);

  const oppsDetailQuery = useSalesOpportunitiesList(forecastOppListParams, {
    enabled: oppsDetailEnabled,
  });

  const rows = q.data?.rows ?? [];
  const meta = q.data?.meta;
  const total = meta?.total ?? rows.length;
  const lastPage = Math.max(1, meta?.last_page ?? 1);
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const groupOptions = useMemo(
    () => [
      { id: 0, label: "All groups" },
      ...groups.map((g) => ({ id: g.id, label: g.name })),
    ],
    [groups],
  );

  const usersForStaffFilter = useMemo(() => {
    if (apiGroupIds.length === 0) return staffUsers;
    return staffUsers.filter((u) =>
      (u.groups ?? []).some((gid) => apiGroupIds.includes(gid)),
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

  const tableLoading = enabled && (q.isLoading || q.isFetching);
  const saving =
    forecastGoalMutation.isPending ||
    notesMutation.isPending ||
    oppPackageMutation.isPending;

  const oppsDetailRows = oppsDetailQuery.data?.data ?? [];

  const handleSaveField = useCallback(
    (value: string) => {
      if (!edit) return;
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || numeric < 1) {
        toast.error("Value must be at least 1.");
        return;
      }
      const monthRange = salesForecastMonthApiRange(edit.month);
      if (!monthRange) {
        toast.error("Could not determine the selected month range.");
        return;
      }

      forecastGoalMutation.mutate(
        {
          userId: edit.userId,
          body: {
            ...monthRange,
            [edit.field]: String(numeric),
          },
        },
        {
          onSuccess: () => {
            setFieldModalOpen(false);
            setEdit(null);
          },
        },
      );
    },
    [edit, forecastGoalMutation],
  );

  const handleOppSaveField = useCallback(
    (value: string) => {
      if (!oppEdit || !forecastOppMonthRange) return;
      const profileId = salesProfileIdFromTableRow(oppEdit.row);
      const staffId =
        salesStaffIdFromTableRow(oppEdit.row) ?? effectiveForecastDetail?.item.user_id;
      if (profileId == null) return;

      if (oppEdit.kind === "note") {
        notesMutation.mutate(
          {
            profileId,
            body: {
              ...forecastOppMonthRange,
              text: value,
              user_id: staffId,
              type: SALES_NOTES_TABLE_TYPE.OPPORTUNITIES,
            },
          },
          {
            onSuccess: () => {
              setOppFieldModalOpen(false);
              setOppEdit(null);
            },
          },
        );
        return;
      }

      if (oppEdit.kind === "number" && oppEdit.field === "exp_package_amount") {
        const n = Number(value);
        if (!Number.isFinite(n)) {
          toast.error("Enter a valid number.");
          return;
        }
        oppPackageMutation.mutate(
          {
            profileId,
            body: {
              ...forecastOppMonthRange,
              package_amount: n,
              user_id: staffId,
            },
          },
          {
            onSuccess: () => {
              setOppFieldModalOpen(false);
              setOppEdit(null);
            },
          },
        );
      }
    },
    [
      oppEdit,
      forecastOppMonthRange,
      effectiveForecastDetail?.item.user_id,
      notesMutation,
      oppPackageMutation,
    ],
  );

  const initialOppModalValue = useMemo(() => {
    if (!oppEdit) return "";
    const raw = oppEdit.row[oppEdit.field];
    if (oppEdit.kind === "note") {
      if (raw && typeof raw === "object" && "text" in raw) {
        return String((raw as { text?: string }).text ?? "");
      }
      return typeof raw === "string" ? raw : "";
    }
    if (raw == null || raw === "") return "";
    return String(raw);
  }, [oppEdit]);

  const oppModalDescription = useMemo(() => {
    if (!oppEdit) return undefined;
    if (oppEdit.kind === "note") {
      return "Updates opportunity notes for this staff member and forecast month.";
    }
    if (oppEdit.field === "exp_package_amount") {
      return "Expected package amount (USD) for this opportunity row.";
    }
    return undefined;
  }, [oppEdit]);

  const openOppPipelineNoteEdit = useCallback(
    (row: SalesTableRow, field: string, ttl: string) => {
      setFieldModalOpen(false);
      setEdit(null);
      setOppEdit({ kind: "note", field, title: ttl, row });
      setOppFieldModalOpen(true);
    },
    [],
  );

  const openOppPipelineNumberEdit = useCallback(
    (row: SalesTableRow, field: string, ttl: string) => {
      setFieldModalOpen(false);
      setEdit(null);
      setOppEdit({ kind: "number", field, title: ttl, row });
      setOppFieldModalOpen(true);
    },
    [],
  );

  const canPrev = page > 1;
  const canNext = page < lastPage;

  return (
    <>
      <SalesPageHeader title={title} description={description} />

      {!online && (
        <div className="mb-6 flex gap-3 rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          <p>Forecasts require a network connection.</p>
        </div>
      )}

      <div className="relative z-10 flex flex-1 flex-col py-6">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-3">
              <FilterDropdown
                portalId="sales-fc-groups"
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
                portalId="sales-fc-staff"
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
                        Show forecasts within this range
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
                  Loading forecasts…
                </p>
              </div>
            ) : online && !groupsLoading && datesValid && q.isError ? (
              <SalesDataFetchError
                title="Unable to load forecasts"
                onRetry={() => q.refetch()}
              />
            ) : tableLoading && !q.isError ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading forecasts…
                </p>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Inbox className="h-10 w-10 text-slate-300" aria-hidden />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">No data</h3>
                  <p className="mx-auto max-w-md text-sm text-slate-500">
                    Try widening the date range or changing group and user filters.
                  </p>
                </div>
              </div>
            ) : effectiveViewMode === "list" ? (
              <SalesForecastTable
                rows={rows}
                sortField={listSort.field}
                sortDirection={listSort.direction}
                onSort={handleSort}
                selectedForecastKey={selectedForecastKey}
                onForecastItemSelect={handleForecastItemSelect}
                onEditGoal={({ month, item, field, title: editTitle }) => {
                  setOppFieldModalOpen(false);
                  setOppEdit(null);
                  const raw = item[field];
                  setEdit({
                    month,
                    userId: item.user_id,
                    field,
                    title: editTitle,
                    currentValue: raw == null ? "" : String(raw),
                  });
                  setFieldModalOpen(true);
                }}
              />
            ) : (
              <SalesForecastGrid
                rows={rows}
                selectedForecastKey={selectedForecastKey}
                onForecastItemSelect={handleForecastItemSelect}
                onEditGoal={({ month, item, field, title: editTitle }) => {
                  setOppFieldModalOpen(false);
                  setOppEdit(null);
                  const raw = item[field];
                  setEdit({
                    month,
                    userId: item.user_id,
                    field,
                    title: editTitle,
                    currentValue: raw == null ? "" : String(raw),
                  });
                  setFieldModalOpen(true);
                }}
              />
            )}
          </div>

          {enabled && online && !q.isError && rows.length > 0 ? (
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

      <ResponsiveModal
        open={Boolean(effectiveForecastDetail)}
        onOpenChange={(open) => {
          if (!open) clearForecastDetailSelection();
        }}
      >
        {effectiveForecastDetail ? (
          <ResponsiveModalContent
            showCloseButton={false}
            className="flex max-h-[min(92vh,920px)] w-[calc(100vw-1.25rem)] max-w-5xl translate-x-[-50%] translate-y-[-50%] flex-col gap-0 overflow-hidden border-slate-200 p-0 sm:max-w-6xl"
          >
            <div className="relative shrink-0 border-b border-slate-100 px-4 pb-4 pt-5 sm:px-6">
              <ResponsiveModalClose asChild>
                <button
                  type="button"
                  className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 sm:right-4 sm:top-4"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </ResponsiveModalClose>
              <ResponsiveModalHeader className="space-y-1 border-0 p-0 pr-10 text-left sm:pr-12">
                <ResponsiveModalTitle className="text-left text-lg font-semibold text-slate-900">
                  {salesForecastUserCellLabel(effectiveForecastDetail.item)}
                </ResponsiveModalTitle>
                <ResponsiveModalDescription className="text-left text-sm text-slate-600">
                  Forecast month{" "}
                  <span className="font-medium text-slate-800">
                    {effectiveForecastDetail.month}
                  </span>{" "}
                  · opportunities for this user
                </ResponsiveModalDescription>
              </ResponsiveModalHeader>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Opportunities
                </p>
                <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
                  <button
                    type="button"
                    onClick={() => setOppDetailViewMode("list")}
                    className={`rounded-lg p-1.5 transition-all ${
                      oppDetailViewMode === "list"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Table view"
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOppDetailViewMode("grid")}
                    className={`rounded-lg p-1.5 transition-all ${
                      oppDetailViewMode === "grid"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Card view"
                  >
                    <GridIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div>
                {oppsDetailQuery.isError ? (
                  <SalesDataFetchError
                    size="compact"
                    title="Unable to load opportunities"
                    onRetry={() => oppsDetailQuery.refetch()}
                  />
                ) : (oppsDetailQuery.isLoading || oppsDetailQuery.isFetching) &&
                  !oppsDetailQuery.isError ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-14">
                    <div className="relative">
                      <div className="h-10 w-10 rounded-full border-4 border-slate-100" />
                      <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                    </div>
                    <p className="text-sm font-medium text-slate-500">
                      Loading opportunities…
                    </p>
                  </div>
                ) : oppsDetailRows.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                    {effectiveOppDetailViewMode === "list"
                      ? "No data available in table."
                      : "No opportunities for this selection."}
                  </div>
                ) : effectiveOppDetailViewMode === "list" ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <SalesPipelineTable
                      kind="opportunities"
                      suppressLoadingEmpty
                      rows={oppsDetailRows}
                      isLoading={false}
                      onEditNote={openOppPipelineNoteEdit}
                      onEditNumber={openOppPipelineNumberEdit}
                    />
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 shadow-sm">
                    <SalesPipelineGrid
                      kind="opportunities"
                      rows={oppsDetailRows}
                      onEditNote={openOppPipelineNoteEdit}
                      onEditNumber={openOppPipelineNumberEdit}
                    />
                  </div>
                )}
              </div>
            </div>
          </ResponsiveModalContent>
        ) : null}
      </ResponsiveModal>

      <SalesFieldEditModal
        open={fieldModalOpen}
        onOpenChange={(o) => {
          setFieldModalOpen(o);
          if (!o) setEdit(null);
        }}
        title={edit?.title ?? ""}
        description="Update this goal for the selected user and month."
        initialValue={edit?.currentValue ?? ""}
        placeholder="Enter value (min 1)"
        fieldType="number"
        minValue={1}
        isSaving={saving}
        onSave={handleSaveField}
      />

      <SalesFieldEditModal
        open={oppFieldModalOpen}
        onOpenChange={(o) => {
          setOppFieldModalOpen(o);
          if (!o) setOppEdit(null);
        }}
        title={oppEdit?.title ?? ""}
        description={oppModalDescription}
        initialValue={initialOppModalValue}
        placeholder={oppEdit?.kind === "note" ? "Enter notes" : "Enter amount"}
        fieldType={oppEdit?.kind === "note" ? "textarea" : "number"}
        isSaving={saving}
        onSave={handleOppSaveField}
      />
    </>
  );
}
