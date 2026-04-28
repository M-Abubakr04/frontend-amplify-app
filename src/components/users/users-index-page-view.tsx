"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Plus,
  UserPlus,
  UserCircle,
  Trash2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  List as ListIcon,
  LayoutGrid as GridIcon,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Filter,
  Check,
  Users,
} from "lucide-react";
import type { User, UserRoleTab } from "@/types/users";
import { USERS_INDEX_ROLE_TABS } from "@/types/users";
import { groupIdsFromSearchParams } from "@/helpers/users-url";
import type { CrmCreateBridgeContext } from "@/types/crm";
import { useUsersList, useDeleteUsers } from "@/hooks/use-users";
import { useGroupsList } from "@/hooks/use-groups";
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
import { UserFormModal } from "@/components/users/user-form-modal";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { CreateFromCrmPickerModal } from "@/components/crm/create-from-crm-picker-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UsersPageView() {
  const isMobile = useIsMobile();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<UserRoleTab>("all");
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [createFromCrmOpen, setCreateFromCrmOpen] = useState(false);
  const [crmUserBridge, setCrmUserBridge] = useState<CrmCreateBridgeContext | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [sort, setSort] = useState("first_name");
  const [sortBy, setSortBy] = useState("asc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const selectedGroupFilterIds = groupIdsFromSearchParams(searchParams);
  const setSelectedGroupFilterIds = useCallback(
    (updater: number[] | ((prev: number[]) => number[])) => {
      const prev = groupIdsFromSearchParams(searchParams);
      const next = typeof updater === "function" ? updater(prev) : updater;
      const url = new URLSearchParams(searchParams.toString());
      url.delete("group");
      for (const id of next) {
        url.append("group", String(id));
      }
      const q = url.toString();
      router.replace(q ? `${pathname}?${q}` : pathname);
    },
    [searchParams, router, pathname],
  );
  const [groupFilterOpen, setGroupFilterOpen] = useState(false);
  const groupFilterRef = useRef<HTMLDivElement>(null);

  const { data: usersData, isLoading, isError, refetch } = useUsersList();
  const accountId = useAccountId();
  const { data: crmListData } = useCrmList(accountId);
  const enabledCrm = crmListData?.list?.find((c) => c.is_enabled) ?? null;
  const { data: groupsData } = useGroupsList();
  const deleteMutation = useDeleteUsers();

  const usersArr = useMemo(() => usersData?.data ?? [], [usersData?.data]);
  const groupsList = useMemo(() => groupsData?.data ?? [], [groupsData?.data]);
  const groupIdToName = useMemo(() => {
    const m = new Map<number, string>();
    groupsList.forEach((g) => m.set(g.id, g.name ?? ""));
    return m;
  }, [groupsList]);

  const getGroupNamesArray = (groupIds: number[] | undefined): string[] => {
    if (!groupIds?.length) return [];
    return groupIds.map((id) => groupIdToName.get(id) ?? `#${id}`).filter(Boolean);
  };

  const formatLastLogin = (value: string | null | undefined): string => {
    if (value == null || value === "") return "Never";
    try {
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return "—";
      return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return "—";
    }
  };

  const handleTabChange = (next: UserRoleTab) => {
    setTab(next);
    setPage(1);
  };

  const toggleGroupFilter = (groupId: number) => {
    setSelectedGroupFilterIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId],
    );
    setPage(1);
  };

  const clearGroupFilter = () => {
    setSelectedGroupFilterIds([]);
    setPage(1);
    setGroupFilterOpen(false);
  };

  useEffect(() => {
    if (!groupFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (groupFilterRef.current?.contains(e.target as Node)) return;
      setGroupFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [groupFilterOpen]);

  const filteredUsers = useMemo(() => {
    let result = [...usersArr];
    if (tab !== "all") {
      const roleLower = tab.toLowerCase();
      result = result.filter(
        (u) => (u.role || u.type || "").toLowerCase() === roleLower,
      );
    }
    if (selectedGroupFilterIds.length > 0) {
      const idSet = new Set(selectedGroupFilterIds);
      result = result.filter((u) => (u.groups ?? []).some((id) => idSet.has(id)));
    }
    if (search.length >= 2) {
      const s = search.toLowerCase();
      result = result.filter((u) => {
        const fullName = `${u.first_name ?? ""} ${u.last_name ?? ""}`
          .trim()
          .toLowerCase();
        return (
          u.email?.toLowerCase().includes(s) ||
          fullName.includes(s) ||
          u.type?.toLowerCase().includes(s)
        );
      });
    }
    result.sort((a, b) => {
      const valA = String((a as unknown as Record<string, unknown>)[sort] ?? "");
      const valB = String((b as unknown as Record<string, unknown>)[sort] ?? "");
      if (valA < valB) return sortBy === "asc" ? -1 : 1;
      if (valA > valB) return sortBy === "asc" ? 1 : -1;
      return 0;
    });
    return result;
  }, [usersArr, tab, selectedGroupFilterIds, search, sort, sortBy]);

  const totalPages = Math.ceil(filteredUsers.length / perPage);
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const from = filteredUsers.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, filteredUsers.length);
  const pagedUsers = useMemo(
    () => filteredUsers.slice((page - 1) * perPage, page * perPage),
    [filteredUsers, page, perPage],
  );

  const handleSort = (field: string) => {
    if (sort === field) setSortBy(sortBy === "asc" ? "desc" : "asc");
    else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ users: [id] });
      toast.success("User deleted successfully");
      setConfirmDelete(null);
    } catch {
      // Error toast in hook
    }
  };

  return (
    <>
      <div className="relative z-15 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Users</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your organization&apos;s users and roles.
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
                      Create User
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
                        setEditingUser(null);
                        setCrmUserBridge(null);
                        setIsFormOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                      Create user
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer rounded-none border-t border-slate-100 px-4 py-2.5 text-sm text-slate-700 focus:bg-slate-50"
                      onSelect={() => {
                        setCreateFromCrmOpen(true);
                      }}
                    >
                      <UserPlus className="h-4 w-4 shrink-0 text-slate-400" />
                      Create user from GMS
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setCrmUserBridge(null);
                    setIsFormOpen(true);
                  }}
                  className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create User</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
                {USERS_INDEX_ROLE_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleTabChange(t.id)}
                    className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                      tab === t.id
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                        : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="relative" ref={groupFilterRef}>
                <button
                  type="button"
                  onClick={() => setGroupFilterOpen((o) => !o)}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                    selectedGroupFilterIds.length > 0
                      ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                      : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Filter className="h-4 w-4 shrink-0" />
                  <span>
                    {selectedGroupFilterIds.length === 0
                      ? "Group"
                      : `Group${selectedGroupFilterIds.length > 1 ? "s" : ""} (${selectedGroupFilterIds.length})`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${groupFilterOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {groupFilterOpen && (
                  <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] max-w-xs overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Filter by group
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Show users in any selected group
                      </p>
                    </div>
                    <div className="max-h-56 overflow-y-auto py-1">
                      {groupsList.length === 0 ? (
                        <p className="px-3 py-4 text-center text-sm text-slate-400">
                          No groups loaded
                        </p>
                      ) : (
                        groupsList.map((g) => {
                          const isSelected = selectedGroupFilterIds.includes(g.id);
                          return (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => toggleGroupFilter(g.id)}
                              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                                  isSelected
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-slate-200 bg-white"
                                }`}
                              >
                                {isSelected ? <Check className="h-3 w-3" /> : null}
                              </span>
                              <span className="truncate font-medium text-slate-700">
                                {g.name || `Group #${g.id}`}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                    {selectedGroupFilterIds.length > 0 && (
                      <div className="border-t border-slate-100 px-2 py-2">
                        <button
                          type="button"
                          onClick={clearGroupFilter}
                          className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                        >
                          Clear filter
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="group relative w-full sm:w-64 md:w-80">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                </div>
                <input
                  type="text"
                  placeholder="Search users..."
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
          </div>

          <div className="min-h-[400px] flex-1">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading users...
                </p>
              </div>
            ) : isError ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
                <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  Unable to load users
                </h3>
                <button
                  onClick={() => refetch()}
                  className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  Try Again
                </button>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <UserCircle className="h-10 w-10 text-slate-300" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  No users found
                </h3>
                <p className="text-sm text-slate-500">
                  No results match your criteria.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setSelectedGroupFilterIds([]);
                    setGroupFilterOpen(false);
                    setPage(1);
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
                        onClick={() => handleSort("first_name")}
                      >
                        <div className="flex items-center gap-2">
                          Name
                          {sort === "first_name" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("email")}
                      >
                        <div className="flex items-center gap-2">
                          Email
                          {sort === "email" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("type")}
                      >
                        <div className="flex items-center gap-2">
                          Type
                          {sort === "type" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600">Groups</th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("last_login")}
                      >
                        <div className="flex items-center gap-2">
                          Last login
                          {sort === "last_login" &&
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
                    {pagedUsers.map((u) => (
                      <tr
                        key={u.id}
                        className="group transition-all hover:bg-blue-50/30"
                      >
                        <td className="px-6 py-4 pl-8">
                          <Link
                            href={`/profile-list?staff=${u.id}`}
                            className="font-medium text-slate-900 hover:text-blue-600"
                          >
                            {[u.first_name, u.last_name].filter(Boolean).join(" ") ||
                              "—"}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{u.email || "—"}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium lowercase text-slate-600">
                            {u.type || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {getGroupNamesArray(u.groups).length ? (
                              getGroupNamesArray(u.groups).map((name, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
                                >
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs italic text-slate-400">
                                None
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className="px-6 py-4 text-slate-600 text-xs whitespace-nowrap"
                          title={u.last_login ?? undefined}
                        >
                          {formatLastLogin(u.last_login)}
                        </td>
                        <td className="px-6 py-4 pr-6 text-right">
                          <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                            <Link
                              href={`/profile-list?staff=${u.id}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="View profiles (this staff)"
                            >
                              <Users className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => {
                                setEditingUser(u);
                                setCrmUserBridge(null);
                                setIsFormOpen(true);
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="Edit User"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(u.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete User"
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
                {pagedUsers.map((u) => (
                  <div
                    key={u.id}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                        {(u.first_name?.[0] || "") + (u.last_name?.[0] || "") || "?"}
                      </div>
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium lowercase text-slate-600">
                        {u.type || "—"}
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="truncate font-bold">
                        <Link
                          href={`/profile-list?staff=${u.id}`}
                          className="text-slate-900 hover:text-blue-600"
                        >
                          {[u.first_name, u.last_name].filter(Boolean).join(" ") || "—"}
                        </Link>
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {u.email || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Last login: {formatLastLogin(u.last_login)}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                          Groups
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {getGroupNamesArray(u.groups)
                            .slice(0, 2)
                            .map((name, i) => (
                              <div
                                key={i}
                                className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600 ring-2 ring-white shadow-sm"
                                title={name}
                              >
                                {name[0]}
                              </div>
                            ))}
                          {getGroupNamesArray(u.groups).length > 2 && (
                            <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-2 ring-white shadow-sm">
                              +{getGroupNamesArray(u.groups).length - 2}
                            </div>
                          )}
                          {getGroupNamesArray(u.groups).length === 0 && (
                            <span className="text-xs italic text-slate-400">None</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                        <Link
                          href={`/profile-list?staff=${u.id}`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="View profiles (this staff)"
                        >
                          <Users className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => {
                            setEditingUser(u);
                            setCrmUserBridge(null);
                            setIsFormOpen(true);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(u.id)}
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

          {filteredUsers.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
                <span className="font-medium text-slate-900">{to}</span> of{" "}
                <span className="font-medium text-slate-900">
                  {filteredUsers.length}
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
            <ResponsiveModalTitle>Delete User?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this user? This action cannot be undone.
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
              {deleteMutation.isPending ? "Deleting..." : "Delete User"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <UserFormModal
        open={isFormOpen}
        onOpenChange={(o) => {
          setIsFormOpen(o);
          if (!o) setCrmUserBridge(null);
        }}
        user={editingUser}
        crmCreateBridge={crmUserBridge}
        onSuccess={() => {
          void refetch();
          setIsFormOpen(false);
          setEditingUser(null);
          setCrmUserBridge(null);
        }}
      />

      {enabledCrm && accountId != null ? (
        <CreateFromCrmPickerModal
          open={createFromCrmOpen}
          onOpenChange={setCreateFromCrmOpen}
          crm={enabledCrm}
          accountId={accountId}
          module="users"
          title="Create User from GMS"
          subtitle="GMS User"
          searchPlaceholder="Start typing to search GMS user…"
          onContinue={(ctx) => {
            setCrmUserBridge(ctx);
            setEditingUser(null);
            setCreateFromCrmOpen(false);
            setIsFormOpen(true);
          }}
        />
      ) : null}
    </>
  );
}
