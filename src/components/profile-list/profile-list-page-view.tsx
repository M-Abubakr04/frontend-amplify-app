"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ProfileImage } from "@/components/profile-image";
import {
  AlertCircle,
  Archive,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  LayoutGrid as GridIcon,
  List as ListIcon,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Target,
  Trash2,
  UserPlus,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import type { ViewMode } from "@/types/components/common";
import type { ProfileListItem, ProfileListTabId } from "@/types/profiles";
import {
  PROFILE_STATUS_ID,
  useAccountFormsList,
  useAssignProgram,
  useBulkAssignGroup,
  useBulkAssignStaff,
  useBulkUpdateProfileStatus,
  useProfilesList,
  useProgramsTree,
  useSendFormNotification,
  useUpdateProfileStatus,
} from "@/hooks/use-profiles-list";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useAccountBoard } from "@/hooks/use-account-board";
import { useGroupsList } from "@/hooks/use-groups";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useUsersList } from "@/hooks/use-users";
import { useAccountId } from "@/hooks/use-account";
import { useCrmList } from "@/hooks/use-crm";
import { useUser } from "@/hooks/use-user";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";
import { CreateFromCrmPickerModal } from "@/components/crm/create-from-crm-picker-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { writeCrmProfileCreateSession } from "@/helpers/crm-create-from-list";
import {
  canAccessFeature,
  canAccessSelectedProfileAction,
} from "@/helpers/feature-permissions";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const FALLBACK_TABS: { id: ProfileListTabId; name: string }[] = [
  { id: 2, name: "Active" },
  { id: "unassigned", name: "Unassigned" },
  { id: 3, name: "Archived" },
  { id: 5, name: "Template" },
  { id: "all", name: "All" },
];

export function ProfileListPageView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMobile = useIsMobile();
  const [selectedTabId, setSelectedTabId] = useState<ProfileListTabId>(2);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateTabScroll = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    updateTabScroll();
    el.addEventListener("scroll", updateTabScroll, { passive: true });
    const ro = new ResizeObserver(updateTabScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateTabScroll);
      ro.disconnect();
    };
  }, [updateTabScroll]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [sortBy, setSortBy] = useState("asc");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [boardFilter, setBoardFilter] = useState<string | undefined>(undefined);
  const [confirmDelete, setConfirmDelete] = useState<ProfileListItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkActionModal, setBulkActionModal] = useState<"archive" | "delete" | null>(
    null,
  );
  const [createFromCrmOpen, setCreateFromCrmOpen] = useState(false);
  const groupFilter = (() => {
    const group = searchParams.get("group");
    if (group == null || group === "") return null;
    const n = Number(group);
    return Number.isInteger(n) ? n : null;
  })();
  const staffFilter = (() => {
    const staff = searchParams.get("staff");
    if (staff == null || staff === "") return null;
    const n = Number(staff);
    return Number.isInteger(n) ? n : null;
  })();
  const { data: userResponse } = useUser();
  const role = userResponse?.data?.roles;
  const canUseGroupFilter = canAccessFeature(role, "dashboard.group_dropdown");
  const canUseUserFilter = canAccessFeature(role, "dashboard.user_dropdown");
  const canUseSelectedProfileOtherActions = canAccessSelectedProfileAction(
    role,
    "other",
  );
  const effectiveGroupFilter = canUseGroupFilter ? groupFilter : null;
  const effectiveStaffFilter = canUseUserFilter ? staffFilter : null;
  const setGroupFilter = (value: number | null) => {
    if (!canUseGroupFilter) return;
    setPage(1);
    const next = new URLSearchParams(searchParams.toString());
    if (value == null) next.delete("group");
    else next.set("group", String(value));
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  };
  const setStaffFilter = (value: number | null) => {
    if (!canUseUserFilter) return;
    setPage(1);
    const next = new URLSearchParams(searchParams.toString());
    if (value == null) next.delete("staff");
    else next.set("staff", String(value));
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  };
  const [assignProgramOpen, setAssignProgramOpen] = useState(false);
  const [sendFormOpen, setSendFormOpen] = useState(false);
  const [assignProgramProfileId, setAssignProgramProfileId] = useState<number | null>(
    null,
  );
  const [sendFormProfileId, setSendFormProfileId] = useState<number | null>(null);
  const [assignProgramProfileIds, setAssignProgramProfileIds] = useState<
    number[] | null
  >(null);
  const [sendFormProfileIds, setSendFormProfileIds] = useState<number[] | null>(null);
  const [assignStaffOpen, setAssignStaffOpen] = useState(false);
  const [assignGroupOpen, setAssignGroupOpen] = useState(false);
  /** When set, attach modals target this profile only (table row / grid); bulk bar clears this. */
  const [attachStaffSingleProfileId, setAttachStaffSingleProfileId] = useState<
    number | null
  >(null);
  const [attachGroupSingleProfileId, setAttachGroupSingleProfileId] = useState<
    number | null
  >(null);
  const [bulkStaffUserIds, setBulkStaffUserIds] = useState<number[]>([]);
  const [bulkGroupIds, setBulkGroupIds] = useState<number[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [programSearch, setProgramSearch] = useState("");
  const [programListOpen, setProgramListOpen] = useState(false);
  const programListRef = useRef<HTMLDivElement>(null);
  const [selectedFormId, setSelectedFormId] = useState<number | null>(null);
  const [groupFilterOpen, setGroupFilterOpen] = useState(false);
  const [staffFilterOpen, setStaffFilterOpen] = useState(false);
  const groupFilterRef = useRef<HTMLDivElement>(null);
  const staffFilterRef = useRef<HTMLDivElement>(null);

  const { data: boardData, isLoading: boardLoading } = useAccountBoard();
  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();
  const { data: programsData } = useProgramsTree({
    search: programSearch,
    page: 1,
    perPage: 500,
  });
  const { data: formsData } = useAccountFormsList();

  const tabs = FALLBACK_TABS;

  const statusParam =
    selectedTabId === "all" ? null : selectedTabId === "unassigned" ? 2 : selectedTabId;
  const withoutStaffParam = selectedTabId === "unassigned" ? 1 : null;

  const { data, isLoading, isError, refetch } = useProfilesList({
    page,
    perPage,
    tab: "active",
    search,
    sort,
    sortBy,
    filter: boardFilter,
    status: statusParam ?? undefined,
    without_staff: withoutStaffParam ?? undefined,
    group: effectiveGroupFilter ?? undefined,
    staff: effectiveStaffFilter ?? undefined,
  });

  useEffect(() => {
    if (
      (canUseGroupFilter && canUseUserFilter) ||
      (groupFilter == null && staffFilter == null)
    ) {
      return;
    }
    const next = new URLSearchParams(searchParams.toString());
    if (!canUseGroupFilter) next.delete("group");
    if (!canUseUserFilter) next.delete("staff");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  }, [
    canUseGroupFilter,
    canUseUserFilter,
    groupFilter,
    pathname,
    router,
    searchParams,
    staffFilter,
  ]);

  const accountId = useAccountId();
  const { data: crmListData } = useCrmList(accountId);
  const enabledCrm = useMemo(
    () => crmListData?.list?.find((c) => c.is_enabled) ?? null,
    [crmListData],
  );
  const canCreateProfilesFromCrm = useMemo(() => {
    const perms = userResponse?.data?.permissions;
    return (
      !!enabledCrm &&
      accountId != null &&
      Array.isArray(perms) &&
      perms.includes("create_profile_from_crm")
    );
  }, [enabledCrm, accountId, userResponse]);

  const total = data?.data.total ?? 0;
  const lastPage = data?.data.last_page ?? 1;
  const profiles = useMemo(() => data?.data.profiles ?? [], [data?.data.profiles]);

  const handleSort = (field: string) => {
    if (sort === field) {
      setSortBy(sortBy === "asc" ? "desc" : "asc");
    } else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  };
  const canPrev = page > 1;
  const canNext = page < lastPage;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const handleTabChange = (next: ProfileListTabId) => {
    setSelectedTabId(next);
    setPage(1);
  };

  const isArchivedTab = selectedTabId === 3;

  // ── Table row action dropdown ──────────────────────────────────────────────
  const [rowMenuOpen, setRowMenuOpen] = useState<number | null>(null);
  const [rowMenuPos, setRowMenuPos] = useState<{ top: number; right: number } | null>(
    null,
  );
  const rowMenuRef = useRef<HTMLDivElement>(null);
  const rowMenuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rowMenuOpen) return;
    const handle = (e: MouseEvent) => {
      if (rowMenuRef.current?.contains(e.target as Node)) return;
      setRowMenuOpen(null);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [rowMenuOpen]);
  const groups = useMemo(() => groupsData?.data ?? [], [groupsData?.data]);
  const allStaffUsers = useMemo(
    () => (usersData?.data ?? []).filter((u) => (u.role ?? u.type) === "staff"),
    [usersData?.data],
  );
  const staffUsers = useMemo(() => {
    if (effectiveGroupFilter == null) return allStaffUsers;
    return allStaffUsers.filter((u) => (u.groups ?? []).includes(effectiveGroupFilter));
  }, [allStaffUsers, effectiveGroupFilter]);

  useEffect(() => {
    if (effectiveStaffFilter == null || effectiveGroupFilter == null) return;
    if (staffUsers.some((u) => u.id === effectiveStaffFilter)) return;
    const id = window.setTimeout(() => setStaffFilter(null), 0);
    return () => window.clearTimeout(id);
  }, [effectiveGroupFilter, effectiveStaffFilter, staffUsers]); // eslint-disable-line react-hooks/exhaustive-deps -- setStaffFilter is inline

  const programs =
    programsData?.programs?.filter(
      (p) =>
        p.title !== "Unattached" &&
        (Array.isArray(p.workouts) ? p.workouts.length : 0) > 0,
    ) ?? [];
  const forms = formsData?.forms ?? [];

  const selectedGroupName =
    effectiveGroupFilter != null
      ? (groups.find((g) => g.id === effectiveGroupFilter)?.name ??
        `#${effectiveGroupFilter}`)
      : null;
  const selectedStaffName =
    effectiveStaffFilter != null
      ? (() => {
          const u = allStaffUsers.find((x) => x.id === effectiveStaffFilter);
          return u
            ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email
            : `#${effectiveStaffFilter}`;
        })()
      : null;

  useEffect(() => {
    if (!groupFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (groupFilterRef.current?.contains(e.target as Node)) return;
      setGroupFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [groupFilterOpen]);

  useEffect(() => {
    if (!staffFilterOpen) return;
    const handle = (e: MouseEvent) => {
      if (staffFilterRef.current?.contains(e.target as Node)) return;
      setStaffFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [staffFilterOpen]);

  useEffect(() => {
    if (!assignProgramOpen || !programListOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (programListRef.current?.contains(target)) return;
      setProgramListOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [assignProgramOpen, programListOpen]);

  const assignProgram = useAssignProgram();
  const sendFormNotification = useSendFormNotification();
  const bulkAssignStaff = useBulkAssignStaff();
  const bulkAssignGroup = useBulkAssignGroup();

  const selectedProfilesForBulk = useMemo(
    () => profiles.filter((p) => selectedIds.includes(p.profile_id)),
    [profiles, selectedIds],
  );

  const bulkStaffOptions = useMemo(
    () =>
      allStaffUsers.map((u) => ({
        id: u.id,
        title:
          [u.first_name, u.last_name].filter(Boolean).join(" ") ||
          u.email ||
          `#${u.id}`,
      })),
    [allStaffUsers],
  );

  const bulkGroupOptions = useMemo(
    () =>
      groups.map((g) => ({
        id: g.id,
        title: g.name || `Group #${g.id}`,
      })),
    [groups],
  );

  const handleAssignProgram = () => {
    const profileIds =
      assignProgramProfileIds && assignProgramProfileIds.length > 0
        ? assignProgramProfileIds
        : assignProgramProfileId != null
          ? [assignProgramProfileId]
          : [];
    if (!selectedProgramId || profileIds.length === 0) return;
    const fromBulk = Boolean(
      assignProgramProfileIds && assignProgramProfileIds.length > 0,
    );
    assignProgram.mutate(
      { programId: selectedProgramId, profileIds },
      {
        onSuccess: () => {
          toast.success(
            fromBulk
              ? `Program assigned to ${profileIds.length} profile(s).`
              : "Program assigned.",
          );
          setAssignProgramOpen(false);
          setAssignProgramProfileId(null);
          setAssignProgramProfileIds(null);
          setSelectedProgramId(null);
          setProgramSearch("");
          setProgramListOpen(false);
          if (fromBulk) clearSelection();
        },
      },
    );
  };

  const bulkAttachProfileIds = useMemo(
    () => selectedProfilesForBulk.map((p) => p.profile_id),
    [selectedProfilesForBulk],
  );

  const staffAttachProfileIds = useMemo(
    () =>
      attachStaffSingleProfileId != null
        ? [attachStaffSingleProfileId]
        : bulkAttachProfileIds,
    [attachStaffSingleProfileId, bulkAttachProfileIds],
  );

  const groupAttachProfileIds = useMemo(
    () =>
      attachGroupSingleProfileId != null
        ? [attachGroupSingleProfileId]
        : bulkAttachProfileIds,
    [attachGroupSingleProfileId, bulkAttachProfileIds],
  );

  const attachStaffTargetLabel = useMemo(() => {
    if (attachStaffSingleProfileId == null) return null;
    const pr = profiles.find((p) => p.profile_id === attachStaffSingleProfileId);
    if (!pr) return null;
    return [pr.first_name, pr.last_name].filter(Boolean).join(" ") || "this profile";
  }, [attachStaffSingleProfileId, profiles]);

  const attachGroupTargetLabel = useMemo(() => {
    if (attachGroupSingleProfileId == null) return null;
    const pr = profiles.find((p) => p.profile_id === attachGroupSingleProfileId);
    if (!pr) return null;
    return [pr.first_name, pr.last_name].filter(Boolean).join(" ") || "this profile";
  }, [attachGroupSingleProfileId, profiles]);

  const handleBulkAssignStaffSubmit = () => {
    if (bulkStaffUserIds.length === 0 || staffAttachProfileIds.length === 0) return;
    const fromBulkSelection = attachStaffSingleProfileId == null;
    bulkAssignStaff.mutate(
      { staffUserIds: bulkStaffUserIds, profileIds: staffAttachProfileIds },
      {
        onSuccess: () => {
          setAssignStaffOpen(false);
          setBulkStaffUserIds([]);
          setAttachStaffSingleProfileId(null);
          if (fromBulkSelection) clearSelection();
        },
      },
    );
  };

  const handleBulkAssignGroupSubmit = () => {
    if (bulkGroupIds.length === 0 || groupAttachProfileIds.length === 0) return;
    const fromBulkSelection = attachGroupSingleProfileId == null;
    bulkAssignGroup.mutate(
      { groupIds: bulkGroupIds, profileIds: groupAttachProfileIds },
      {
        onSuccess: () => {
          setAssignGroupOpen(false);
          setBulkGroupIds([]);
          setAttachGroupSingleProfileId(null);
          if (fromBulkSelection) clearSelection();
        },
      },
    );
  };

  const handleSendForm = () => {
    const profileIds =
      sendFormProfileIds && sendFormProfileIds.length > 0
        ? sendFormProfileIds
        : sendFormProfileId != null
          ? [sendFormProfileId]
          : [];
    if (!selectedFormId || profileIds.length === 0) return;
    const fromBulk = Boolean(sendFormProfileIds && sendFormProfileIds.length > 0);
    sendFormNotification.mutate(
      { formId: selectedFormId, profile_ids: profileIds },
      {
        onSuccess: () => {
          toast.success(
            fromBulk
              ? `Form send requested for ${profileIds.length} profile(s).`
              : "Form send requested.",
          );
          setSendFormOpen(false);
          setSendFormProfileId(null);
          setSendFormProfileIds(null);
          setSelectedFormId(null);
          if (fromBulk) clearSelection();
        },
      },
    );
  };

  const handlePerPageChange = (value: number) => {
    setPerPage(value);
    setPage(1);
  };

  const updateStatus = useUpdateProfileStatus();
  const bulkUpdateStatus = useBulkUpdateProfileStatus();

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };
  const selectAllOnPage = () => {
    setSelectedIds(profiles.map((p) => p.profile_id));
  };
  const clearSelection = () => setSelectedIds([]);
  const isSelected = (id: number) => selectedIds.includes(id);
  const isAllPageSelected =
    profiles.length > 0 && profiles.every((p) => selectedIds.includes(p.profile_id));

  const executeBulkStatus = (statusId: number, label: string) => {
    if (selectedIds.length === 0) return;
    bulkUpdateStatus.mutate(
      { statusId, profileIds: selectedIds },
      {
        onSuccess: () => {
          toast.success(`${selectedIds.length} profile(s) ${label}`);
          clearSelection();
          setBulkActionModal(null);
          if (statusId === PROFILE_STATUS_ID.deleted) setPage(1);
        },
      },
    );
  };

  const getInitials = (first?: string | null, last?: string | null) => {
    return `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase();
  };

  const handleStatusChange = (profileId: number, statusId: number) => {
    updateStatus.mutate(
      { profileId, statusId },
      {
        onSuccess: () => {
          const label =
            statusId === PROFILE_STATUS_ID.archived
              ? "Archived"
              : statusId === PROFILE_STATUS_ID.deleted
                ? "Deleted"
                : "Updated";
          toast.success(`Profile ${label}`);
        },
      },
    );
  };

  const handleConfirmDelete = (p: ProfileListItem) => {
    setConfirmDelete(p);
  };

  const executeDelete = () => {
    if (!confirmDelete) return;
    handleStatusChange(confirmDelete.profile_id, PROFILE_STATUS_ID.deleted);
    setConfirmDelete(null);
  };

  return (
    <>
      {/* stats cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4 px-4 md:px-8 lg:px-10 mt-6">
        {boardLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="h-8 w-12 rounded-lg bg-slate-200 mb-2" />
                <div className="h-4 w-28 rounded bg-slate-100" />
              </div>
            ))
          : boardData?.data.map((item, idx) => {
              const isActive = boardFilter === item.filter;
              const labelMap: Record<string, string> = {
                without_completed_parq: "Missing PAR-Q",
                with_overdue_metrics: "Overdue Metrics",
                without_goal: "No Goals",
              };
              const label = labelMap[item.filter] ?? "No Metrics";
              return (
                <button
                  key={idx}
                  onClick={() => setBoardFilter(isActive ? undefined : item.filter)}
                  className={`flex flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left md:flex-row md:items-center md:gap-2.5 md:px-5 md:py-4 ${
                    isActive
                      ? "border-blue-500/50 bg-blue-50/80 ring-2 ring-blue-500/20"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <p className="text-2xl font-bold text-slate-900 md:text-3xl">
                    {item.value}
                  </p>
                  <p className="text-xs font-semibold text-slate-600 md:text-base">
                    {label}
                  </p>
                </button>
              );
            })}
      </div>

      <div className="relative z-15 px-4 md:px-8 lg:px-10">
        <div className="relative z-20">
          <div className="flex flex-col justify-end gap-6 md:flex-row md:items-end">
            <div className="flex flex-wrap items-center gap-3">
              {canCreateProfilesFromCrm && enabledCrm && accountId != null ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                    >
                      <Plus className="h-4 w-4" />
                      Create Profile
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
                      asChild
                      className="cursor-pointer rounded-none p-0 focus:bg-slate-50"
                    >
                      <Link
                        href="/profile-list/create"
                        className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700"
                      >
                        <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                        Create profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer rounded-none border-t border-slate-100 px-4 py-2.5 text-sm text-slate-700 focus:bg-slate-50"
                      onSelect={() => {
                        setCreateFromCrmOpen(true);
                      }}
                    >
                      <UserRoundPlus className="h-4 w-4 shrink-0 text-slate-400" />
                      Create profile from GMS
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href="/profile-list/create"
                  className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Profile</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        ref={rowMenuContainerRef}
        className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10"
      >
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 xl:flex-row xl:items-center xl:justify-between lg:px-6 lg:py-5">
            <div className="relative min-w-0">
              {canScrollLeft && (
                <button
                  type="button"
                  onClick={() =>
                    tabsRef.current?.scrollBy({ left: -160, behavior: "smooth" })
                  }
                  className="absolute left-0 top-0 z-10 flex h-full items-center rounded-l-xl bg-linear-to-r from-white via-white/90 to-transparent pl-1 pr-3"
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
                  className="absolute right-0 top-0 z-10 flex h-full items-center rounded-r-xl bg-linear-to-l from-white via-white/90 to-transparent pr-1 pl-3"
                >
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </button>
              )}
              <div
                ref={tabsRef}
                className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 [-webkit-overflow-scrolling:touch]"
              >
                {tabs.map((t) => (
                  <button
                    key={String(t.id)}
                    onClick={() => handleTabChange(t.id)}
                    className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                      selectedTabId === t.id
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                        : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap xl:shrink-0">
              {canUseGroupFilter && (
                <div ref={groupFilterRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setGroupFilterOpen((o) => !o)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                      groupFilter != null
                        ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                        : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <Filter className="h-4 w-4 shrink-0" />
                    <span className="truncate max-w-[140px]">
                      {selectedGroupName ?? "Group"}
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
                          Show profiles in selected group
                        </p>
                      </div>
                      <div className="max-h-56 overflow-y-auto py-1">
                        {groups.length === 0 ? (
                          <p className="px-3 py-4 text-center text-sm text-slate-400">
                            No groups loaded
                          </p>
                        ) : (
                          groups.map((g) => {
                            const isSelected = groupFilter === g.id;
                            return (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => {
                                  setGroupFilter(g.id);
                                  setPage(1);
                                  setGroupFilterOpen(false);
                                }}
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
                      {groupFilter != null && (
                        <div className="border-t border-slate-100 px-2 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setGroupFilter(null);
                              setPage(1);
                              setGroupFilterOpen(false);
                            }}
                            className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                          >
                            Clear filter
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              {canUseUserFilter && (
                <div ref={staffFilterRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setStaffFilterOpen((o) => !o)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                      staffFilter != null
                        ? "border-blue-200 bg-blue-50 text-blue-700 ring-1 ring-blue-200/60"
                        : "border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <Filter className="h-4 w-4 shrink-0" />
                    <span className="truncate max-w-[140px]">
                      {selectedStaffName ?? "Staff"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${staffFilterOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {staffFilterOpen && (
                    <div className="absolute left-0 top-full z-50 mt-2 min-w-[220px] max-w-xs overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
                      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Filter by staff
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Show profiles assigned to selected staff
                        </p>
                      </div>
                      <div className="max-h-56 overflow-y-auto py-1">
                        {staffUsers.length === 0 ? (
                          <p className="px-3 py-4 text-center text-sm text-slate-400">
                            {groupFilter != null
                              ? "No staff in this group"
                              : "No staff loaded"}
                          </p>
                        ) : (
                          staffUsers.map((u) => {
                            const isSelected = staffFilter === u.id;
                            const label =
                              [u.first_name, u.last_name].filter(Boolean).join(" ") ||
                              u.email ||
                              `#${u.id}`;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  setStaffFilter(u.id);
                                  setPage(1);
                                  setStaffFilterOpen(false);
                                }}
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
                                  {label}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                      {staffFilter != null && (
                        <div className="border-t border-slate-100 px-2 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setStaffFilter(null);
                              setPage(1);
                              setStaffFilterOpen(false);
                            }}
                            className="w-full rounded-lg py-2 text-center text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                          >
                            Clear filter
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              <div className="group relative w-full sm:w-64 md:w-80">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                </div>
                <input
                  type="text"
                  placeholder="Search by name, email..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden h-8 w-[1px] bg-slate-200 sm:block" />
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
                  onChange={(e) => handlePerPageChange(Number(e.target.value))}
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
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading profiles...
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
            ) : profiles.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Users className="h-10 w-10 text-slate-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    No profiles found
                  </h3>
                  <p className="text-sm text-slate-500">
                    {typeof navigator !== "undefined" && !navigator.onLine
                      ? "You're offline. Load this page while online to view profiles offline."
                      : "We couldn't find any result matching your criteria."}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                    setSelectedTabId("all");
                    setGroupFilter(null);
                    setStaffFilter(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : effectiveViewMode === "list" ? (
              <div className="overflow-x-auto">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAssignProgramProfileIds([...selectedIds]);
                        setAssignProgramProfileId(null);
                        setAssignProgramOpen(true);
                      }}
                      disabled={assignProgram.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Target className="h-4 w-4" />
                      Add program
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSendFormProfileIds([...selectedIds]);
                        setSendFormProfileId(null);
                        setSendFormOpen(true);
                      }}
                      disabled={sendFormNotification.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      Send form
                    </button>
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttachStaffSingleProfileId(null);
                          setBulkStaffUserIds([]);
                          setAssignStaffOpen(true);
                        }}
                        disabled={bulkAssignStaff.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <UserPlus className="h-4 w-4" />
                        Assign staff
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttachGroupSingleProfileId(null);
                          setBulkGroupIds([]);
                          setAssignGroupOpen(true);
                        }}
                        disabled={bulkAssignGroup.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Users className="h-4 w-4" />
                        Assign group
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && !isArchivedTab && (
                      <button
                        type="button"
                        onClick={() => setBulkActionModal("archive")}
                        disabled={bulkUpdateStatus.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Archive className="h-4 w-4" />
                        Archive
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => setBulkActionModal("delete")}
                        disabled={bulkUpdateStatus.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="w-10 px-2 py-4 pl-4">
                        <button
                          type="button"
                          onClick={() =>
                            isAllPageSelected ? clearSelection() : selectAllOnPage()
                          }
                          className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                          aria-label={isAllPageSelected ? "Deselect all" : "Select all"}
                        >
                          {isAllPageSelected ? <Check className="h-3.5 w-3.5" /> : null}
                        </button>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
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
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("birthday")}
                      >
                        <div className="flex items-center gap-2">
                          Age
                          {sort === "birthday" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600">Staff</th>
                      <th className="px-6 py-4 font-semibold text-slate-600">PAR-Q</th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("last_test")}
                      >
                        <div className="flex items-center gap-2">
                          Last Tested
                          {sort === "last_test" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("last_goal")}
                      >
                        <div className="flex items-center gap-2">
                          Next Goal
                          {sort === "last_goal" &&
                            (sortBy === "asc" ? (
                              <ChevronUp className="h-4 w-4 text-blue-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-blue-500" />
                            ))}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("overdue_metrics")}
                      >
                        <div className="flex items-center gap-2">
                          Overdue Metrics
                          {sort === "overdue_metrics" &&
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
                      <th className="px-6 py-4 text-right font-semibold text-slate-600">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {profiles.map((p, idx) => (
                      <tr
                        key={p.profile_id}
                        className="group transition-all hover:bg-blue-50/30"
                        style={{ animationDelay: `${idx * 30}ms` }}
                      >
                        <td className="w-10 px-2 py-4 pl-4">
                          <button
                            type="button"
                            onClick={() => toggleSelection(p.profile_id)}
                            className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                            aria-label={
                              isSelected(p.profile_id) ? "Deselect" : "Select"
                            }
                          >
                            {isSelected(p.profile_id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                        </td>
                        <td className="px-6 py-4 pl-8">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 shadow-sm ring-2 ring-white">
                              <ProfileImage
                                src={p.pic}
                                alt="Profile"
                                fill
                                className="rounded-full object-cover"
                                fallback={getInitials(p.first_name, p.last_name)}
                              />
                            </div>
                            <div className="font-semibold text-slate-900 transition-colors group-hover:text-blue-600">
                              <Link href={`/profile/${p.profile_id}/overview`}>
                                {[p.first_name, p.last_name]
                                  .filter(Boolean)
                                  .join(" ") || "Unnamed User"}
                              </Link>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600">{p.age ?? "—"}</span>
                        </td>
                        <td className="px-6 py-4">
                          {!p.staff?.length ? (
                            <span className="text-xs italic text-slate-400">
                              Unassigned
                            </span>
                          ) : p.staff.length === 1 ? (
                            <div className="text-xs font-medium text-slate-700">
                              {p.staff[0].name}
                            </div>
                          ) : (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="text-xs font-medium text-slate-700 cursor-pointer underline decoration-dotted">
                                    {p.staff[0].name} +{p.staff.length - 1}
                                  </div>
                                </TooltipTrigger>

                                <TooltipContent>
                                  <div className="flex flex-col gap-1">
                                    {p.staff.map((s, i) => (
                                      <div key={i}>{s.name}</div>
                                    ))}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {p.is_parq_completed === 0 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{" "}
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                              <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />{" "}
                              {p.is_parq_completed === -1 ? "Incomplete" : "Unknown"}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-slate-600">
                            {p.last_test || "Never"}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-slate-600">
                            {p.last_goal || "—"}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {p.overdue_metrics > 0 ? (
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                              {p.overdue_metrics} Overdue
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">None</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-500">
                            {p.email || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-4 pr-6 text-right">
                          <div className="flex items-center justify-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const triggerRect =
                                  e.currentTarget.getBoundingClientRect();
                                const containerRect =
                                  rowMenuContainerRef.current?.getBoundingClientRect();
                                if (!containerRect) return;
                                setRowMenuPos({
                                  top: triggerRect.bottom - containerRect.top + 6,
                                  right: containerRect.right - triggerRect.right,
                                });
                                setRowMenuOpen((prev) =>
                                  prev === p.profile_id ? null : p.profile_id,
                                );
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <>
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAssignProgramProfileIds([...selectedIds]);
                        setAssignProgramProfileId(null);
                        setAssignProgramOpen(true);
                      }}
                      disabled={assignProgram.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Target className="h-4 w-4" />
                      Add program
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSendFormProfileIds([...selectedIds]);
                        setSendFormProfileId(null);
                        setSendFormOpen(true);
                      }}
                      disabled={sendFormNotification.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      Send form
                    </button>
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttachStaffSingleProfileId(null);
                          setBulkStaffUserIds([]);
                          setAssignStaffOpen(true);
                        }}
                        disabled={bulkAssignStaff.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <UserPlus className="h-4 w-4" />
                        Assign staff
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttachGroupSingleProfileId(null);
                          setBulkGroupIds([]);
                          setAssignGroupOpen(true);
                        }}
                        disabled={bulkAssignGroup.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Users className="h-4 w-4" />
                        Assign group
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && !isArchivedTab && (
                      <button
                        type="button"
                        onClick={() => setBulkActionModal("archive")}
                        disabled={bulkUpdateStatus.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Archive className="h-4 w-4" />
                        Archive
                      </button>
                    )}
                    {canUseSelectedProfileOtherActions && (
                      <button
                        type="button"
                        onClick={() => setBulkActionModal("delete")}
                        disabled={bulkUpdateStatus.isPending}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {profiles.map((p, idx) => (
                    <div
                      key={p.profile_id}
                      className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSelection(p.profile_id)}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100 mt-0.5"
                            aria-label={
                              isSelected(p.profile_id) ? "Deselect" : "Select"
                            }
                          >
                            {isSelected(p.profile_id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                          <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-700 ring-4 ring-slate-50">
                            <ProfileImage
                              src={p.pic}
                              alt="Profile"
                              fill
                              className="rounded-full object-cover"
                              fallback={getInitials(p.first_name, p.last_name)}
                            />
                          </div>
                        </div>
                        <div
                          className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${p.status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}
                        >
                          {p.status}
                        </div>
                      </div>
                      <div className="mt-4">
                        <Link
                          href={`/profile/${p.profile_id}/overview`}
                          className="block"
                        >
                          <h3 className="truncate font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                            {[p.first_name, p.last_name].filter(Boolean).join(" ") ||
                              "Unnamed User"}
                          </h3>
                        </Link>
                        <p className="truncate text-xs text-slate-500">
                          {p.email || "No email"}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase text-slate-400">
                            Last Test
                          </span>
                          <span className="text-xs font-semibold text-slate-700">
                            {p.last_test || "—"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setAssignProgramProfileId(p.profile_id);
                              setAssignProgramProfileIds(null);
                              setAssignProgramOpen(true);
                            }}
                            disabled={assignProgram.isPending}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                            title="Assign program"
                          >
                            <Target className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSendFormProfileId(p.profile_id);
                              setSendFormProfileIds(null);
                              setSendFormOpen(true);
                            }}
                            disabled={sendFormNotification.isPending}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                            title="Send form"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                          {canUseSelectedProfileOtherActions && (
                            <button
                              type="button"
                              onClick={() => {
                                setAttachStaffSingleProfileId(p.profile_id);
                                setBulkStaffUserIds([]);
                                setAssignStaffOpen(true);
                              }}
                              disabled={bulkAssignStaff.isPending}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                              title="Assign staff"
                            >
                              <UserPlus className="h-4 w-4" />
                            </button>
                          )}
                          {canUseSelectedProfileOtherActions && (
                            <button
                              type="button"
                              onClick={() => {
                                setAttachGroupSingleProfileId(p.profile_id);
                                setBulkGroupIds([]);
                                setAssignGroupOpen(true);
                              }}
                              disabled={bulkAssignGroup.isPending}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                              title="Assign group"
                            >
                              <Users className="h-4 w-4" />
                            </button>
                          )}
                          {canUseSelectedProfileOtherActions && !isArchivedTab && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  p.profile_id,
                                  PROFILE_STATUS_ID.archived,
                                )
                              }
                              disabled={updateStatus.isPending}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                              title="Archive"
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                          )}
                          {canUseSelectedProfileOtherActions && (
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(p)}
                              disabled={updateStatus.isPending}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {profiles.length > 0 && (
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
        </div>

        {/* Row action dropdown — absolute inside relative container, scrolls with page */}
        {rowMenuOpen !== null && rowMenuPos && (
          <div
            ref={rowMenuRef}
            className="absolute overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5"
            style={{
              top: rowMenuPos.top,
              right: rowMenuPos.right,
              zIndex: 50,
              minWidth: "160px",
            }}
          >
            <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Actions
              </p>
            </div>
            <div className="py-1">
              <button
                type="button"
                onClick={() => {
                  setAssignProgramProfileId(rowMenuOpen);
                  setAssignProgramProfileIds(null);
                  setAssignProgramOpen(true);
                  setRowMenuOpen(null);
                }}
                disabled={assignProgram.isPending}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <Target className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-medium text-slate-700">Assign program</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSendFormProfileId(rowMenuOpen);
                  setSendFormProfileIds(null);
                  setSendFormOpen(true);
                  setRowMenuOpen(null);
                }}
                disabled={sendFormNotification.isPending}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <Send className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-medium text-slate-700">Send form</span>
              </button>
              {canUseSelectedProfileOtherActions && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachStaffSingleProfileId(rowMenuOpen);
                    setBulkStaffUserIds([]);
                    setAssignStaffOpen(true);
                    setRowMenuOpen(null);
                  }}
                  disabled={bulkAssignStaff.isPending}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="font-medium text-slate-700">Assign staff</span>
                </button>
              )}
              {canUseSelectedProfileOtherActions && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachGroupSingleProfileId(rowMenuOpen);
                    setBulkGroupIds([]);
                    setAssignGroupOpen(true);
                    setRowMenuOpen(null);
                  }}
                  disabled={bulkAssignGroup.isPending}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <Users className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="font-medium text-slate-700">Assign group</span>
                </button>
              )}
              {canUseSelectedProfileOtherActions && !isArchivedTab && (
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(rowMenuOpen, PROFILE_STATUS_ID.archived);
                    setRowMenuOpen(null);
                  }}
                  disabled={updateStatus.isPending}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <Archive className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="font-medium text-slate-700">Archive</span>
                </button>
              )}
            </div>
            {canUseSelectedProfileOtherActions && (
              <div className="border-t border-slate-100 py-1">
                <button
                  type="button"
                  onClick={() => {
                    const profile = profiles.find((p) => p.profile_id === rowMenuOpen);
                    if (profile) handleConfirmDelete(profile);
                    setRowMenuOpen(null);
                  }}
                  disabled={updateStatus.isPending}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4 shrink-0 text-rose-400" />
                  <span className="font-medium text-rose-600">Delete</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-900">Delete profile?</h4>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-medium">
                {[confirmDelete.first_name, confirmDelete.last_name]
                  .filter(Boolean)
                  .join(" ") || "this profile"}
              </span>
              ? This will set the profile status to Deleted.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={updateStatus.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {updateStatus.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {bulkActionModal === "delete" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-900">
              Delete {selectedIds.length} profile(s)?
            </h4>
            <p className="mt-2 text-sm text-slate-600">
              This will set the selected profile(s) status to Deleted.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkActionModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeBulkStatus(PROFILE_STATUS_ID.deleted, "deleted")}
                disabled={bulkUpdateStatus.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {bulkUpdateStatus.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {bulkActionModal === "archive" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-900">
              Archive {selectedIds.length} profile(s)?
            </h4>
            <p className="mt-2 text-sm text-slate-600">
              The selected profile(s) will be moved to Archived.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkActionModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  executeBulkStatus(PROFILE_STATUS_ID.archived, "archived")
                }
                disabled={bulkUpdateStatus.isPending}
                className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {bulkUpdateStatus.isPending ? "Archiving…" : "Archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ResponsiveModal
        open={assignProgramOpen}
        onOpenChange={(open) => {
          if (!open) {
            setAssignProgramOpen(false);
            setAssignProgramProfileId(null);
            setAssignProgramProfileIds(null);
            setSelectedProgramId(null);
            setProgramSearch("");
            setProgramListOpen(false);
          }
        }}
      >
        <ResponsiveModalContent className="md:max-w-lg">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Target className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Assign program</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {assignProgramProfileIds?.length
                ? `Choose a program to assign to ${assignProgramProfileIds.length} selected profile(s).`
                : "Choose a program to assign to this profile."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 px-4 md:px-0">
            <div ref={programListRef} className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Program</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search or select program..."
                  value={programSearch}
                  onChange={(e) => {
                    setProgramSearch(e.target.value);
                    setSelectedProgramId(null);
                    setProgramListOpen(true);
                  }}
                  onFocus={() => setProgramListOpen(true)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400">
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${programListOpen ? "rotate-180" : ""}`}
                  />
                </span>
                {programListOpen && (
                  <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                    {programs.length === 0 ? (
                      <p className="px-3 py-4 text-center text-sm text-slate-500">
                        No programs found
                      </p>
                    ) : (
                      programs.map((prog) => (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => {
                            setSelectedProgramId(prog.id);
                            setProgramSearch(prog.title);
                            setProgramListOpen(false);
                          }}
                          className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                        >
                          {prog.title}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setAssignProgramOpen(false);
                setAssignProgramProfileId(null);
                setAssignProgramProfileIds(null);
                setSelectedProgramId(null);
                setProgramSearch("");
                setProgramListOpen(false);
              }}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssignProgram}
              disabled={!selectedProgramId || assignProgram.isPending}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {assignProgram.isPending ? "Assigning…" : "Assign"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal
        open={sendFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSendFormOpen(false);
            setSendFormProfileId(null);
            setSendFormProfileIds(null);
            setSelectedFormId(null);
          }
        }}
      >
        <ResponsiveModalContent className="md:max-w-lg">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Send className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Send form</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {sendFormProfileIds?.length
                ? `Choose a form to send to ${sendFormProfileIds.length} selected profile(s). They will receive a notification to complete it.`
                : "Choose a form to send to this profile. They will receive a notification to complete it."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 px-4 md:px-0">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Form</label>
              <select
                value={selectedFormId ?? ""}
                onChange={(e) =>
                  setSelectedFormId(
                    e.target.value === "" ? null : Number(e.target.value),
                  )
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Select a form</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setSendFormOpen(false);
                setSendFormProfileId(null);
                setSendFormProfileIds(null);
                setSelectedFormId(null);
              }}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendForm}
              disabled={!selectedFormId || sendFormNotification.isPending}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {sendFormNotification.isPending ? "Sending…" : "Send"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal
        open={assignStaffOpen}
        onOpenChange={(open) => {
          if (!open) {
            setAssignStaffOpen(false);
            setBulkStaffUserIds([]);
            setAttachStaffSingleProfileId(null);
          }
        }}
      >
        <ResponsiveModalContent className="md:max-w-lg max-md:overflow-visible">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <UserPlus className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Assign staff</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {attachStaffTargetLabel ? (
                <>
                  Pick one or more staff to add to{" "}
                  <span className="font-medium text-slate-800">
                    {attachStaffTargetLabel}
                  </span>
                  . Existing assignments are kept.
                </>
              ) : (
                <>
                  Pick one or more staff to add to {selectedIds.length} selected profile
                  {selectedIds.length === 1 ? "" : "s"}. Existing assignments are kept.
                </>
              )}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 overflow-visible px-4 md:px-0">
            <MultiSelectDropdown
              label="Staff"
              placeholder="Select staff…"
              options={bulkStaffOptions}
              selected={bulkStaffUserIds}
              onChange={setBulkStaffUserIds}
              disabled={bulkAssignStaff.isPending}
              preferViewportPlacement
            />
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setAssignStaffOpen(false);
                setBulkStaffUserIds([]);
                setAttachStaffSingleProfileId(null);
              }}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkAssignStaffSubmit}
              disabled={
                bulkStaffUserIds.length === 0 ||
                bulkAssignStaff.isPending ||
                staffAttachProfileIds.length === 0
              }
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {bulkAssignStaff.isPending ? "Assigning…" : "Assign"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal
        open={assignGroupOpen}
        onOpenChange={(open) => {
          if (!open) {
            setAssignGroupOpen(false);
            setBulkGroupIds([]);
            setAttachGroupSingleProfileId(null);
          }
        }}
      >
        <ResponsiveModalContent className="md:max-w-lg max-md:overflow-visible">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Assign group</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {attachGroupTargetLabel ? (
                <>
                  Pick one or more groups to add to{" "}
                  <span className="font-medium text-slate-800">
                    {attachGroupTargetLabel}
                  </span>
                  . Existing assignments are kept.
                </>
              ) : (
                <>
                  Pick one or more groups to add to {selectedIds.length} selected
                  profile
                  {selectedIds.length === 1 ? "" : "s"}. Existing assignments are kept.
                </>
              )}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 overflow-visible px-4 md:px-0">
            <MultiSelectDropdown
              label="Groups"
              placeholder="Select groups…"
              options={bulkGroupOptions}
              selected={bulkGroupIds}
              onChange={setBulkGroupIds}
              disabled={bulkAssignGroup.isPending}
              preferViewportPlacement
            />
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setAssignGroupOpen(false);
                setBulkGroupIds([]);
                setAttachGroupSingleProfileId(null);
              }}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkAssignGroupSubmit}
              disabled={
                bulkGroupIds.length === 0 ||
                bulkAssignGroup.isPending ||
                groupAttachProfileIds.length === 0
              }
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {bulkAssignGroup.isPending ? "Assigning…" : "Assign"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {canCreateProfilesFromCrm && enabledCrm && accountId != null ? (
        <CreateFromCrmPickerModal
          open={createFromCrmOpen}
          onOpenChange={setCreateFromCrmOpen}
          crm={enabledCrm}
          accountId={accountId}
          module="profiles"
          title="Create Profile from GMS"
          subtitle="GMS Profile"
          searchPlaceholder="Start typing to search GMS profile…"
          onContinue={(ctx) => {
            writeCrmProfileCreateSession({
              accountId: ctx.accountId,
              crmId: ctx.crmId,
              crmIdentifier: ctx.crmIdentifier,
              externalId: ctx.externalId,
              single: ctx.single,
            });
            router.push("/profile-list/create");
          }}
        />
      ) : null}
    </>
  );
}
