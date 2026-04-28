"use client";

import { useRef, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Plus,
  RefreshCw,
  HelpCircle,
  AlertCircle,
  LayoutGrid as GridIcon,
  List as ListIcon,
  Link2,
  UserRoundPlus,
  CheckCircle2,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMappings, useDeleteMapping, useRefreshMappings } from "@/hooks/use-crm";
import { useUser } from "@/hooks/use-user";
import { CRM_TABLE_PAGE_SIZES, formatSyncDate } from "@/helpers/crm";
import { AddMappingModal } from "./add-mapping-modal";
import { CreateProfilesFromCrmModal } from "./create-profiles-from-crm-modal";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { CrmMappingsTabProps } from "@/types/crm";
import type { ViewMode } from "@/types/components/common";

export function MappingsTab({
  crm,
  accountId,
  module,
  moduleLabel,
  crmData,
  onRefreshCrmData,
}: CrmMappingsTabProps) {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("internal_text");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [addOpen, setAddOpen] = useState(false);
  const [addDropdownOpen, setAddDropdownOpen] = useState(false);
  const [createFromCrmOpen, setCreateFromCrmOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const addDropdownRef = useRef<HTMLDivElement>(null);

  const { data: userData } = useUser();
  const canCreateProfileFromCrm = !!userData?.data?.permissions?.includes(
    "create_profile_from_crm",
  );

  const { data, isLoading, isError, refetch } = useMappings(accountId, crm.id, module, {
    page,
    limit,
    sortBy,
    sortDirection: sortDir,
  });

  const deleteMutation = useDeleteMapping();
  const refreshMutation = useRefreshMappings();

  const mappings = data?.list ?? [];
  const lastPage = data?.pagination?.last_page ?? 1;
  const total = data?.pagination?.total ?? mappings.length;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const canPrev = page > 1;
  const canNext = page < lastPage;

  const syncTimestamp = crmData?.syncs?.[module]?.sync_started_at;

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleDelete = async () => {
    if (deleteConfirm == null) return;
    await deleteMutation.mutateAsync({
      accountId,
      crmId: crm.id,
      module,
      mappingId: deleteConfirm,
    });
    setDeleteConfirm(null);
    if (page === 1) refetch();
    else setPage(1);
  };

  const handleRefresh = () => {
    refreshMutation.mutate({ accountId, crmId: crm.id, module });
    onRefreshCrmData();
  };

  const renderSortTh = (col: string, label: string) => (
    <th
      key={col}
      className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
      onClick={() => handleSort(col)}
    >
      <div className="flex items-center gap-2">
        {label}
        {sortBy === col &&
          (sortDir === "asc" ? (
            <ChevronUp className="h-4 w-4 text-blue-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-blue-500" />
          ))}
      </div>
    </th>
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 xl:flex-row xl:items-center xl:justify-between lg:px-6 lg:py-5">
        <div className="flex items-center gap-3 flex-wrap">
          {syncTimestamp && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>{formatSyncDate(syncTimestamp)}</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-4 w-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-64">
                    <p>
                      Synchronization may take some time. Refresh the page to see
                      changes.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap xl:shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshMutation.isPending}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshMutation.isPending ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            {module === "profiles" ? (
              <div className="relative" ref={addDropdownRef}>
                <button
                  type="button"
                  onClick={() => setAddDropdownOpen((prev) => !prev)}
                  className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                >
                  <Plus className="h-4 w-4" />
                  Add
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {addDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setAddDropdownOpen(false)}
                    />
                    <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                        onClick={() => {
                          setAddDropdownOpen(false);
                          setAddOpen(true);
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4 text-slate-400" />
                        Add Mapping
                      </button>
                      {canCreateProfileFromCrm && (
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                          onClick={() => {
                            setAddDropdownOpen(false);
                            setCreateFromCrmOpen(true);
                          }}
                        >
                          <UserRoundPlus className="h-4 w-4 text-slate-400" />
                          Create Profiles from GMS
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Table view"
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                title="Grid view"
              >
                <GridIcon className="h-4 w-4" />
              </button>
            </div>
            <select
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              {CRM_TABLE_PAGE_SIZES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="min-h-[400px] flex-1">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
            <p className="animate-pulse text-sm font-medium text-slate-500">
              Loading mappings…
            </p>
          </div>
        ) : isError ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
            <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                Unable to load data
              </h3>
              <p className="mx-auto max-w-xs text-sm text-slate-500">
                We couldn&apos;t connect to the server. Please check your internet
                connection.
              </p>
            </div>
            <button
              onClick={() => refetch()}
              className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
            >
              Try Again
            </button>
          </div>
        ) : mappings.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
            <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
              <Link2 className="h-10 w-10 text-slate-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                No mappings found
              </h3>
              <p className="text-sm text-slate-500">
                No data available in table. Add a mapping to get started.
              </p>
            </div>
          </div>
        ) : effectiveViewMode === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {renderSortTh("internal_text", `TrainerMetrics ${moduleLabel}`)}
                  {renderSortTh("external_text", `GMS ${moduleLabel}`)}
                  {renderSortTh("sync_at", "Last Sync Date")}
                  <th className="px-6 py-4 text-right font-semibold text-slate-600">
                    Remove
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {mappings.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="group transition-all hover:bg-blue-50/30"
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-900">
                        {item.internal?.text || item.internal_text || "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {item.external?.text || item.external_text || "—"}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {item.sync_at
                        ? new Date(item.sync_at).toLocaleString("en-US")
                        : "—"}
                    </td>
                    <td className="px-6 py-4 pr-6 text-right">
                      <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(item.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          title="Remove mapping"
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
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {mappings.map((item, idx) => (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div>
                  <h3 className="truncate font-bold text-slate-900">
                    {item.internal?.text || item.internal_text || "—"}
                  </h3>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    CRM: {item.external?.text || item.external_text || "—"}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                      Last Sync
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {item.sync_at
                        ? new Date(item.sync_at).toLocaleDateString("en-US")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm(item.id)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {mappings.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
            <span className="font-medium text-slate-900">{to}</span> of{" "}
            <span className="font-medium text-slate-900">{total}</span> results
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={!canPrev}
              onClick={() => canPrev && setPage((p) => p - 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={!canNext}
              onClick={() => canNext && setPage((p) => p + 1)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add Mapping Modal */}
      <AddMappingModal
        open={addOpen}
        onOpenChange={setAddOpen}
        crm={crm}
        accountId={accountId}
        module={module}
        moduleLabel={moduleLabel}
        onSuccess={() => {
          if (page === 1) refetch();
          else setPage(1);
        }}
      />

      {module === "profiles" && (
        <CreateProfilesFromCrmModal
          open={createFromCrmOpen}
          onOpenChange={setCreateFromCrmOpen}
          crm={crm}
          accountId={accountId}
          onSuccess={() => {
            if (page === 1) refetch();
            else setPage(1);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-900">Remove mapping?</h4>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to remove this mapping? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Removing…" : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
