"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Users,
  UsersRound,
  Trash2,
  ChevronRight,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  List as ListIcon,
  LayoutGrid as GridIcon,
  Pencil,
  ChevronLeft,
} from "lucide-react";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { useGroupsList, useDeleteGroups, Group } from "@/hooks/use-groups";
import type { CrmCreateBridgeContext } from "@/types/crm";
import { toast } from "sonner";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { GroupFormDrawer } from "@/components/groups/group-form-drawer";
import { CreateFromCrmPickerModal } from "@/components/crm/create-from-crm-picker-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function GroupsPageView() {
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [createFromCrmOpen, setCreateFromCrmOpen] = useState(false);
  const [crmGroupBridge, setCrmGroupBridge] = useState<CrmCreateBridgeContext | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [sort, setSort] = useState("name");
  const [sortBy, setSortBy] = useState("asc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data: groupsData, isLoading, isError, refetch } = useGroupsList();
  const accountId = useAccountId();
  const { data: crmListData } = useCrmList(accountId);
  const enabledCrm = crmListData?.list?.find((c) => c.is_enabled) ?? null;

  const deleteMutation = useDeleteGroups();

  const filteredGroups = useMemo(() => {
    const groupsArr = groupsData?.data || [];
    let result = [...groupsArr];
    if (search.length >= 2) {
      const s = search.toLowerCase();
      result = result.filter(
        (g) =>
          g.name.toLowerCase().includes(s) || g.description?.toLowerCase().includes(s),
      );
    }

    result.sort((a, b) => {
      const valA = String((a as unknown as Record<string, unknown>)[sort] ?? "");
      const valB = String((b as unknown as Record<string, unknown>)[sort] ?? "");
      if (valA < valB) return sortBy === "asc" ? -1 : 1;
      if (valA > valB) return sortBy === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [groupsData?.data, search, sort, sortBy]);

  const totalPages = Math.ceil(filteredGroups.length / perPage);
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const from = filteredGroups.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, filteredGroups.length);

  const pagedGroups = useMemo(() => {
    return filteredGroups.slice((page - 1) * perPage, page * perPage);
  }, [filteredGroups, page, perPage]);

  const handleSort = (field: string) => {
    if (sort === field) {
      setSortBy(sortBy === "asc" ? "desc" : "asc");
    } else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ groups: [id] });
      toast.success("Group deleted successfully");
      setConfirmDelete(null);
    } catch {
      // Error toast is handled by the mutation hook
    }
  };

  return (
    <>
      <div className="relative z-15 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Groups</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your organization&apos;s training groups and assignments.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {enabledCrm && accountId != null ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                    >
                      <Plus className="h-4 w-4" />
                      Create Group
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    collisionPadding={12}
                    className="w-56 min-w-48 max-w-[min(14rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 shadow-lg"
                  >
                    <DropdownMenuItem
                      className="cursor-pointer rounded-none px-4 py-2.5 text-sm text-slate-700 focus:bg-slate-50"
                      onSelect={() => {
                        setEditingGroup(null);
                        setCrmGroupBridge(null);
                        setIsFormOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                      Create group
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer rounded-none border-t border-slate-100 px-4 py-2.5 text-sm text-slate-700 focus:bg-slate-50"
                      onSelect={() => {
                        setCreateFromCrmOpen(true);
                      }}
                    >
                      <UsersRound className="h-4 w-4 shrink-0 text-slate-400" />
                      Create group from GMS
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(null);
                    setCrmGroupBridge(null);
                    setIsFormOpen(true);
                  }}
                  className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Group</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            <div className="group relative w-full sm:w-64 md:w-80">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
              </div>
              <input
                type="text"
                placeholder="Search groups..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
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
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50, 100].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="min-h-[400px] flex-1">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading groups...
                </p>
              </div>
            ) : isError ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
                <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    Unable to load groups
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
            ) : filteredGroups.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Users className="h-10 w-10 text-slate-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    No groups found
                  </h3>
                  <p className="text-sm text-slate-500">
                    We couldn&apos;t find any results matching your criteria.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : effectiveViewMode === "list" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 first:pl-8 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("name")}
                      >
                        <div className="flex items-center gap-2">
                          Name
                          {sort === "name" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th className="w-80 px-6 py-4 font-semibold text-slate-600">
                        Description
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600">
                        Supervisors
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("total_staff")}
                      >
                        <div className="flex items-center gap-2">
                          Staff
                          {sort === "total_staff" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("total_profiles")}
                      >
                        <div className="flex items-center gap-2">
                          Profiles
                          {sort === "total_profiles" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th className="px-6 py-4 text-right font-semibold text-slate-600"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pagedGroups.map((group, idx) => (
                      <tr
                        key={group.id}
                        className="group transition-all hover:bg-blue-50/30"
                        style={{ animationDelay: `${idx * 30}ms` }}
                      >
                        <td className="px-6 py-4 pl-8">
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/profile-list?group=${group.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-600"
                            >
                              {group.name}
                            </Link>
                          </div>
                        </td>
                        <td className="w-40 px-6 py-4">
                          <span className="text-sm text-slate-600 line-clamp-2 wrap-break-word">
                            {group.description || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {group.supervisor?.length ? (
                              group.supervisor.map((s, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
                                >
                                  {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs italic text-slate-400">
                                None
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-semibold text-slate-700">
                            {group.total_staff}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <Users className="h-3.5 w-3.5" />
                            {group.total_profiles}
                          </div>
                        </td>
                        <td className="px-6 py-4 pr-6 text-right">
                          <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                            <Link
                              href={`/profile-list?group=${group.id}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="View profiles in this group"
                            >
                              <Users className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => {
                                setEditingGroup(group);
                                setCrmGroupBridge(null);
                                setIsFormOpen(true);
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="Edit Group"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(group.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Group"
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
                {pagedGroups.map((group, idx) => (
                  <div
                    key={group.id}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="truncate font-bold">
                        <Link
                          href={`/profile-list?group=${group.id}`}
                          className="text-slate-900 hover:text-blue-600"
                        >
                          {group.name}
                        </Link>
                      </h3>
                      <div className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 shadow-sm ring-1 ring-slate-900/5">
                        {group.total_profiles} PROFILES
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 h-8">
                        {group.description || "No description provided."}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                          Supervisor
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {group.supervisor?.slice(0, 2).map((s, i) => (
                            <div
                              key={i}
                              className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600 ring-2 ring-white shadow-sm"
                              title={s}
                            >
                              {s[0]}
                            </div>
                          ))}
                          {(group.supervisor?.length || 0) > 2 && (
                            <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-2 ring-white shadow-sm">
                              +{(group.supervisor?.length || 0) - 2}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                        <Link
                          href={`/profile-list?group=${group.id}`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="View profiles in this group"
                        >
                          <Users className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => {
                            setEditingGroup(group);
                            setCrmGroupBridge(null);
                            setIsFormOpen(true);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(group.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Delete"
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
          {filteredGroups.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
                <span className="font-medium text-slate-900">{to}</span> of{" "}
                <span className="font-medium text-slate-900">
                  {filteredGroups.length}
                </span>{" "}
                results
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
        </div>
      </div>

      {/* Delete Confirmation */}
      <ResponsiveModal
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete Group?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this group? This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              onClick={() => confirmDelete !== null && handleDelete(confirmDelete)}
              disabled={deleteMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Group"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* Group Form */}
      <GroupFormDrawer
        open={isFormOpen}
        onOpenChange={(o) => {
          setIsFormOpen(o);
          if (!o) setCrmGroupBridge(null);
        }}
        group={editingGroup}
        crmCreateBridge={crmGroupBridge}
        onSuccess={() => {
          void refetch();
          setIsFormOpen(false);
          setEditingGroup(null);
          setCrmGroupBridge(null);
        }}
      />

      {enabledCrm && accountId != null ? (
        <CreateFromCrmPickerModal
          open={createFromCrmOpen}
          onOpenChange={setCreateFromCrmOpen}
          crm={enabledCrm}
          accountId={accountId}
          module="groups"
          title="Create Group from GMS"
          subtitle="GMS Group"
          searchPlaceholder="Start typing to search GMS group…"
          onContinue={(ctx) => {
            setCrmGroupBridge(ctx);
            setEditingGroup(null);
            setCreateFromCrmOpen(false);
            setIsFormOpen(true);
          }}
        />
      ) : null}
    </>
  );
}
