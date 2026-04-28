"use client";

import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Resolver, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useProfileDetail,
  useProfileFormsList,
  useProfileFormDetail,
  useUpdateProfile,
  useSaveProfileNote,
  useUpdateProfileForm,
  useProfileMetrics,
  useUpdateProfileMetric,
} from "@/hooks/use-profile-detail";
import type {
  ProfileFormListItem,
  ProfileFormDetailInput,
  ProfileMetricItem,
} from "@/types/profiles";
import {
  useParQ,
  useUploadProfilePhoto,
  useSetProfilePhoto,
} from "@/hooks/use-profiles-list";
import { useGroupsList } from "@/hooks/use-groups";
import { useUsersList } from "@/hooks/use-users";
import { ProfileImage } from "@/components/profile-image";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";
import {
  profileFormSchema,
  buildProfilePayload,
  profileToFormValues,
  MONTHS,
  DAYS,
  YEARS,
  type ProfileFormValues,
} from "@/lib/profile-form-utils";
import { FileText, Loader2, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import {
  PROFILE_INFO_PAGE_TABS,
  type ParQAnswer,
  type ParQQuestion,
  type ParqSignatureFile,
} from "@/types/profiles";
import { SignatureModal } from "@/components/signature-modal";
import { SignatureImageByUrl } from "@/components/profile/signature-image-by-url";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { dataUrlToFile } from "@/helpers/files";
import { profileDisplayInitials } from "@/helpers/profile-display";
import {
  MetricManagementCard,
  MetricManagementRow,
} from "@/components/profile/profile-metric-management";
import ReactQuill from "react-quill-new";

export function ProfileIdInfoPageView() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;

  const [activeTab, setActiveTab] = useState(0);
  const [notepadText, setNotepadText] = useState("");
  const [parqAnswers, setParqAnswers] = useState<ParQAnswer[]>([]);
  const [parqSignature, setParqSignature] = useState<ParqSignatureFile | null>(null);
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  /** When set, signature modal is for this form input id; when null, modal is for PAR-Q */
  const [signatureModalForFormInputId, setSignatureModalForFormInputId] = useState<
    number | null
  >(null);
  const [formAnswersByFormId, setFormAnswersByFormId] = useState<
    Record<number, Record<number, string | number | null | ParqSignatureFile>>
  >({});

  const { data: profile, isLoading: profileLoading } = useProfileDetail(profileId);
  const { data: profileForms = [] } = useProfileFormsList(profileId);
  const { data: parqData } = useParQ();
  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();

  const updateProfileMutation = useUpdateProfile(profileId);
  const saveNoteMutation = useSaveProfileNote(profileId);
  const updateFormMutation = useUpdateProfileForm(profileId);
  const queryClient = useQueryClient();
  const uploadPhoto = useUploadProfilePhoto();
  const setProfilePhoto = useSetProfilePhoto();
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const { data: profileMetrics = [], isLoading: metricsLoading } = useProfileMetrics(
    profileId ?? null,
  );
  const updateMetricMutation = useUpdateProfileMetric(profileId ?? null);
  const isMobile = useIsMobile();

  const profileInfoForms = useMemo(
    () =>
      profileForms.filter(
        (f: ProfileFormListItem) => f.pages?.includes("profile-info") ?? true,
      ),
    [profileForms],
  );

  const tabs = useMemo(
    () => [
      ...PROFILE_INFO_PAGE_TABS,
      ...profileInfoForms.map((f: ProfileFormListItem, idx: number) => ({
        id: PROFILE_INFO_PAGE_TABS.length + idx,
        label: f.tab_name ?? f.name ?? `Form ${f.id}`,
        icon: FileText,
        formId: f.id,
      })),
    ],
    [profileInfoForms],
  );

  const activeFormId =
    activeTab >= PROFILE_INFO_PAGE_TABS.length
      ? (profileInfoForms[activeTab - PROFILE_INFO_PAGE_TABS.length]?.id ?? null)
      : null;

  const { data: formDetailData, isLoading: formDetailLoading } = useProfileFormDetail(
    profileId,
    activeFormId,
  );

  const groups = useMemo(() => groupsData?.data ?? [], [groupsData?.data]);
  const allUsers = useMemo(() => usersData?.data ?? [], [usersData?.data]);
  const parqList: ParQQuestion[] = Array.isArray(parqData?.data) ? parqData.data : [];

  const users = useMemo(
    () =>
      (
        allUsers as {
          id: number;
          first_name?: string;
          last_name?: string;
          role?: string;
          type?: string;
        }[]
      )
        .filter((u) => (u.role ?? u.type) === "staff")
        .sort((a, b) =>
          `${a.first_name} ${a.last_name}`.localeCompare(
            `${b.first_name} ${b.last_name}`,
          ),
        ),
    [allUsers],
  );
  const groupOptions = useMemo(
    () => groups.map((g) => ({ id: g.id, title: g.name })),
    [groups],
  );
  const staffOptions = useMemo(
    () => users.map((u) => ({ id: u.id, title: `${u.first_name} ${u.last_name}` })),
    [users],
  );

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema) as Resolver<ProfileFormValues>,
    defaultValues: profileToFormValues(profile ?? {}),
  });

  useEffect(() => {
    if (!profile) return;
    form.reset(profileToFormValues(profile));

    form.trigger();
  }, [profile]);
  useEffect(() => {
    console.log("form errors", form.formState.errors);
  }, [form.formState.errors]);
  useEffect(() => {
    if (profile) {
      form.reset(profileToFormValues(profile));
      setNotepadText(profile.notepad_text ?? "");
      setParqAnswers(
        (profile.parq ?? []).map((a) => ({
          parq_id:
            typeof a.parq_id === "number"
              ? a.parq_id
              : Number((a as { id?: string }).id) || 0,
          value: a.value ?? null,
        })),
      );
      setParqSignature(profile.parq_signature ?? null);
    }
    // Intentionally only re-run when profile id changes to avoid resetting form on every profile refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const watchGroups = form.watch("groups");
  const watchMeasurement = form.watch("measurement_system");
  const primaryGroupOptions =
    watchGroups?.map((gid) => groups.find((g) => g.id === gid)).filter(Boolean) ?? [];

  const formPayload = formDetailData?.data;
  const formMeta = formPayload?.form;
  const formInputs = formPayload?.inputs ?? [];

  const getInputId = useCallback(
    (inp: ProfileFormDetailInput) => inp.id ?? inp.input_id ?? 0,
    [],
  );

  useEffect(() => {
    if (activeFormId != null && formInputs.length > 0) {
      const initial: Record<number, string | number | null | ParqSignatureFile> = {};
      formInputs.forEach((inp: ProfileFormDetailInput) => {
        if (inp.type === "section") return;
        const inputKey = getInputId(inp);
        const v = inp.value;
        if (v === null || v === undefined) initial[inputKey] = null;
        else if (
          typeof v === "object" &&
          v !== null &&
          ("path" in v || "thumbnail_path" in v || "id" in v)
        )
          initial[inputKey] = v as ParqSignatureFile;
        else initial[inputKey] = v as string | number;
      });
      setFormAnswersByFormId((prev) => ({
        ...prev,
        [activeFormId]: { ...initial, ...prev[activeFormId] },
      }));
    }
    // formInputs identity changes often; length + activeFormId is enough to re-run when form or tab changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFormId, formInputs.length, getInputId]);

  const currentFormAnswers =
    activeFormId != null ? (formAnswersByFormId[activeFormId] ?? {}) : {};
  const setFormAnswer = useCallback(
    (inputId: number, value: string | number | null | ParqSignatureFile) => {
      if (activeFormId == null) return;
      setFormAnswersByFormId((prev) => ({
        ...prev,
        [activeFormId]: { ...prev[activeFormId], [inputId]: value },
      }));
    },
    [activeFormId],
  );

  const handleSaveProfileInfo = form.handleSubmit((values) => {
    const payload = buildProfilePayload(values, parqAnswers, parqSignature, undefined);
    updateProfileMutation.mutate(payload);
  });

  const handleSaveNotepad = () => {
    saveNoteMutation.mutate({ notepad_text: notepadText });
  };

  const handleSaveParq = () => {
    updateProfileMutation.mutate({
      parq: parqAnswers.map((a) => ({ parq_id: a.parq_id, value: a.value })),
      parq_signature: parqSignature ?? undefined,
    });
  };

  const setParq = useCallback(
    (parqId: number, value: string | number | ParqSignatureFile | null) => {
      setParqAnswers((prev) => {
        const i = prev.findIndex((a) => a.parq_id === parqId);
        const next = i >= 0 ? [...prev] : [...prev, { parq_id: parqId, value }];
        if (i >= 0) next[i] = { parq_id: parqId, value };
        else next[next.length - 1] = { parq_id: parqId, value };
        return next;
      });
    },
    [],
  );

  if (profileLoading && !profile) {
    return (
      <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        Profile not found.
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
        <div className="no-scrollbar flex flex-wrap items-center gap-3 overflow-x-auto pb-2 lg:pb-0">
          <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 touch-manipulation ${
                  activeTab === t.id
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                <t.icon className="h-4 w-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8">
        {activeTab === 0 && (
          <form onSubmit={handleSaveProfileInfo} className="mx-auto space-y-6">
            <h3 className="text-lg font-semibold text-slate-900">
              Profile Information
            </h3>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Left: all fields */}
              <div className="min-w-0 space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      First Name *
                    </label>
                    <input
                      {...form.register("first_name")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      maxLength={50}
                    />
                    {form.formState.errors.first_name && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.first_name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Last Name *
                    </label>
                    <input
                      {...form.register("last_name")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      maxLength={50}
                    />
                    {form.formState.errors.last_name && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.last_name.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Sex *</label>
                    <select
                      {...form.register("gender")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {form.formState.errors.gender && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.gender.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Measurement System
                    </label>
                    <select
                      {...form.register("measurement_system")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="imperial">Imperial</option>
                      <option value="metric">Metric</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">
                    Birthday *
                  </label>
                  <div className="flex gap-2">
                    <select
                      {...form.register("birthday_month")}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Month</option>
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      {...form.register("birthday_day")}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Day</option>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <select
                      {...form.register("birthday_year")}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(form.formState.errors.birthday_year ??
                    form.formState.errors.birthday_month ??
                    form.formState.errors.birthday_day) && (
                    <p className="text-sm text-red-600">
                      Please fill all birthday fields.
                    </p>
                  )}
                </div>

                {watchMeasurement === "imperial" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Height (ft) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={8}
                        {...form.register("heightFt", { valueAsNumber: true })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                      {form.formState.errors.heightFt && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.heightFt.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Height (in) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={11}
                        {...form.register("heightIn", { valueAsNumber: true })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                      {form.formState.errors.heightIn && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.heightIn.message}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Height (m) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={1}
                      max={3}
                      {...form.register("heightM", { valueAsNumber: true })}
                      className="w-full max-w-[120px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    {form.formState.errors.heightM && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.heightM.message}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      {...form.register("email")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    {form.formState.errors.email && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Phone</label>
                    <input
                      {...form.register("phone_number")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <MultiSelectDropdown
                    label="Groups"
                    placeholder="Select groups..."
                    options={groupOptions}
                    selected={form.watch("groups") ?? []}
                    onChange={(selected) => {
                      form.setValue("groups", selected);
                      if (selected.length <= 1)
                        form.setValue("primary_group", selected[0] ?? null);
                    }}
                  />
                  {primaryGroupOptions.length > 1 && (
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700">
                        Primary Group *
                      </label>
                      <select
                        {...form.register("primary_group", { valueAsNumber: true })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Select primary group</option>
                        {primaryGroupOptions.map(
                          (g) =>
                            g && (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ),
                        )}
                      </select>
                    </div>
                  )}
                  <MultiSelectDropdown
                    label="Staff"
                    placeholder="Select staff..."
                    options={staffOptions}
                    selected={form.watch("staffs") ?? []}
                    onChange={(selected) => form.setValue("staffs", selected)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Profile access
                  </label>
                  <div className="flex flex-wrap gap-6">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        value="1"
                        {...form.register("client_access")}
                        className="border-slate-300 text-blue-600"
                      />
                      <span className="text-sm text-slate-700">
                        Allow access to Profile
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        value="0"
                        {...form.register("client_access")}
                        className="border-slate-300 text-blue-600"
                      />
                      <span className="text-sm text-slate-700">
                        Do not allow access to Profile
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      InBody User Token
                    </label>
                    <input
                      {...form.register("inbody_user_token", {
                        setValueAs: (v) => (v === "" ? "" : String(v)),
                      })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Styku Email
                    </label>
                    <input
                      type="email"
                      {...form.register("styku_email")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Evolt Email
                    </label>
                    <input
                      type="email"
                      {...form.register("evolt_email")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">
                      Evolt Phone
                    </label>
                    <input
                      {...form.register("evolt_phone")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {updateProfileMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save
                </button>
              </div>

              {/* Right: profile photo */}
              <div className="flex flex-col items-center justify-start gap-3 rounded-2xl p-6">
                <label className="text-sm font-medium text-slate-700">
                  Profile Photo
                </label>
                <div className="h-36 w-36 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100">
                  <ProfileImage
                    src={profile.pic ?? null}
                    alt=""
                    fill
                    className="object-cover"
                    fallback={
                      <span className="flex h-full w-full items-center justify-center text-sm font-medium text-slate-600">
                        {profileDisplayInitials(profile.first_name, profile.last_name)}
                      </span>
                    }
                  />
                </div>
                <input
                  ref={profilePhotoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file || !profileId) return;
                    try {
                      const data = await uploadPhoto.mutateAsync(file);
                      await setProfilePhoto.mutateAsync({ profileId, fileId: data.id });
                      queryClient.invalidateQueries({
                        queryKey: ["profile-detail", String(profileId)],
                      });
                      toast.success("Profile photo updated.");
                    } catch {
                      toast.error("Failed to update profile photo.");
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => profilePhotoInputRef.current?.click()}
                  disabled={uploadPhoto.isPending || setProfilePhoto.isPending}
                  className="w-full max-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {uploadPhoto.isPending || setProfilePhoto.isPending ? (
                    <span className="inline-flex items-center justify-center gap-1">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                      Updating…
                    </span>
                  ) : (
                    "Change photo"
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {activeTab === 1 && (
          <div className="min-w-0 space-y-6">
            <h3 className="text-lg font-semibold text-slate-900">Metric Management</h3>
            {metricsLoading ? (
              <div className="flex flex-col items-center justify-center gap-4 py-12">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading metrics…
                </p>
              </div>
            ) : profileMetrics.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-slate-50/50 py-16 text-center">
                <SlidersHorizontal className="h-10 w-10 text-slate-300" />
                <p className="text-sm font-medium text-slate-600">
                  No metrics configured
                </p>
              </div>
            ) : isMobile ? (
              <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
                {profileMetrics.map((m: ProfileMetricItem) => (
                  <MetricManagementCard
                    key={m.metric_id}
                    item={m}
                    onUpdate={(payload) => updateMetricMutation.mutate(payload)}
                    isPending={updateMetricMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="px-6 py-4 font-semibold text-slate-600 first:pl-8">
                        Category
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600">Metric</th>
                      <th className="px-6 py-4 font-semibold text-slate-600 w-32">
                        Days Between
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600 pr-6">
                        Show
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {profileMetrics.map((m: ProfileMetricItem) => (
                      <MetricManagementRow
                        key={m.metric_id}
                        item={m}
                        onUpdate={(payload) => updateMetricMutation.mutate(payload)}
                        isPending={updateMetricMutation.isPending}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 2 && (
          <div className="mx-auto  space-y-6">
            <h3 className="text-lg font-semibold text-slate-900">PAR-Q</h3>
            {parqList.length === 0 ? (
              <p className="text-sm text-slate-500">No PAR-Q questions configured.</p>
            ) : (
              <>
                <div className="space-y-4">
                  {parqList.map((item, index) => {
                    const answer = parqAnswers.find(
                      (a) => a.parq_id === item.id,
                    )?.value;
                    const text = (item.question ??
                      item.title ??
                      (item as { text?: string }).text ??
                      "") as string;
                    const type = (item.type ?? "radio") as string;

                    if (type === "textarea") {
                      return (
                        <div key={item.id} className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            {index + 1}. {text}
                          </label>
                          <textarea
                            value={typeof answer === "string" ? answer : ""}
                            onChange={(e) => setParq(item.id, e.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                          />
                        </div>
                      );
                    }
                    if (type === "signature") {
                      const sigUrl =
                        parqSignature?.thumbnail_path ?? parqSignature?.path ?? null;
                      return (
                        <div key={item.id} className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            {index + 1}. {text}
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            {sigUrl ? (
                              <>
                                <SignatureImageByUrl url={sigUrl} />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSignatureModalForFormInputId(null);
                                      setSignatureModalOpen(true);
                                    }}
                                    className="text-sm font-medium text-blue-600 hover:underline"
                                  >
                                    Change
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setParqSignature(null);
                                      setParq(item.id, null);
                                    }}
                                    className="text-sm text-red-600 hover:underline"
                                  >
                                    Clear
                                  </button>
                                </div>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSignatureModalForFormInputId(null);
                                  setSignatureModalOpen(true);
                                }}
                                className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Add E-Signature
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={item.id} className="space-y-2">
                        <p className="block text-sm font-medium text-slate-700">
                          {index + 1}. {text}
                        </p>
                        <div className="flex flex-col gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`parq-${item.id}`}
                              checked={answer === 1}
                              onChange={() => setParq(item.id, 1)}
                              className="border-slate-300 text-blue-600"
                            />
                            <span className="text-sm text-slate-700">Yes</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`parq-${item.id}`}
                              checked={answer === 0}
                              onChange={() => setParq(item.id, 0)}
                              className="border-slate-300 text-blue-600"
                            />
                            <span className="text-sm text-slate-700">No</span>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleSaveParq}
                  disabled={updateProfileMutation.isPending}
                  className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {updateProfileMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save
                </button>
              </>
            )}
          </div>
        )}

        {activeTab === 3 && (
          <div className="mx-auto space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Notepad</h3>
            <ReactQuill
              theme="snow"
              value={notepadText}
              onChange={setNotepadText}
              modules={{
                toolbar: [
                  ["bold", "italic", "underline", "strike"],
                  [{ list: "ordered" }, { list: "bullet" }],
                  ["clean"],
                ],
              }}
              formats={["bold", "italic", "underline", "strike", "list"]}
            />
            <button
              type="button"
              onClick={handleSaveNotepad}
              disabled={saveNoteMutation.isPending}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {saveNoteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Save
            </button>
          </div>
        )}

        {activeTab >= PROFILE_INFO_PAGE_TABS.length && (
          <>
            {formDetailLoading ? (
              <div className="flex items-center gap-2 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading form…
              </div>
            ) : formMeta && formInputs.length >= 0 && activeFormId != null ? (
              <div className="mx-auto  space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">
                  {formMeta.name}
                </h3>
                {formMeta.description && (
                  <p className="text-sm text-slate-600">{formMeta.description}</p>
                )}
                <div className="space-y-4">
                  {([...formInputs] as ProfileFormDetailInput[])
                    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
                    .map((input) => {
                      const inputKey = getInputId(input);
                      if (input.type === "section") {
                        return (
                          <h4
                            key={inputKey}
                            className="text-base font-semibold text-slate-900"
                          >
                            {input.label}
                          </h4>
                        );
                      }
                      const value = currentFormAnswers[inputKey] ?? input.value ?? null;

                      if (input.type === "survey") {
                        return (
                          <div key={inputKey} className="space-y-2">
                            <label className="block text-sm font-medium text-slate-700">
                              {input.label}
                            </label>
                            <div className="flex flex-col gap-2">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`form-${inputKey}`}
                                  checked={value === 1}
                                  onChange={() => setFormAnswer(inputKey, 1)}
                                  className="border-slate-300 text-blue-600"
                                />
                                <span className="text-sm">Yes</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`form-${inputKey}`}
                                  checked={value === 0}
                                  onChange={() => setFormAnswer(inputKey, 0)}
                                  className="border-slate-300 text-blue-600"
                                />
                                <span className="text-sm">No</span>
                              </label>
                            </div>
                          </div>
                        );
                      }
                      if (input.type === "number") {
                        const from = input.from ?? -Infinity;
                        const to = input.to ?? Infinity;
                        const numValue =
                          typeof value === "number"
                            ? value
                            : value !== null && value !== undefined
                              ? Number(value)
                              : "";
                        return (
                          <div key={inputKey} className="space-y-1">
                            <label className="text-sm font-medium text-slate-700">
                              {input.label}
                            </label>
                            <input
                              type="number"
                              min={from}
                              max={to}
                              value={numValue}
                              onChange={(e) => {
                                const v =
                                  e.target.value === "" ? null : Number(e.target.value);
                                setFormAnswer(inputKey, v);
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            />
                          </div>
                        );
                      }
                      if (input.type === "signature") {
                        const sigFile =
                          value &&
                          typeof value === "object" &&
                          value !== null &&
                          ("id" in value ||
                            "path" in value ||
                            "thumbnail_path" in value)
                            ? (value as ParqSignatureFile)
                            : null;
                        const sigUrl = sigFile?.thumbnail_path ?? sigFile?.path ?? null;
                        return (
                          <div key={inputKey} className="space-y-1">
                            <label className="text-sm font-medium text-slate-700">
                              {input.label}
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              {sigUrl ? (
                                <>
                                  <SignatureImageByUrl url={sigUrl} />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSignatureModalForFormInputId(inputKey);
                                        setSignatureModalOpen(true);
                                      }}
                                      className="text-sm font-medium text-blue-600 hover:underline"
                                    >
                                      Change
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setFormAnswer(inputKey, null)}
                                      className="text-sm text-red-600 hover:underline"
                                    >
                                      Clear
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSignatureModalForFormInputId(inputKey);
                                    setSignatureModalOpen(true);
                                  }}
                                  className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  Add E-Signature
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div key={inputKey} className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            {input.label}
                          </label>
                          <input
                            type="text"
                            value={
                              value !== null && value !== undefined ? String(value) : ""
                            }
                            onChange={(e) =>
                              setFormAnswer(inputKey, e.target.value || null)
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                          />
                        </div>
                      );
                    })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const answers = Object.entries(currentFormAnswers)
                      .filter(([, v]) => v !== null && v !== undefined && v !== "")
                      .map(([input_id, value]) => ({
                        input_id: Number(input_id),
                        value: value as string | number | null | ParqSignatureFile,
                      }));
                    updateFormMutation.mutate({ form_id: activeFormId, answers });
                  }}
                  disabled={updateFormMutation.isPending}
                  className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {updateFormMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Form not found.</p>
            )}
          </>
        )}
      </div>

      <SignatureModal
        key={signatureModalOpen ? "open" : "closed"}
        open={signatureModalOpen}
        onSave={async (dataUrl) => {
          const file = dataUrlToFile(dataUrl);
          try {
            const data = await uploadPhoto.mutateAsync(file);
            const formInputId = signatureModalForFormInputId;
            if (formInputId != null && activeFormId != null) {
              setFormAnswer(formInputId, data as ParqSignatureFile);
              setSignatureModalForFormInputId(null);
            } else {
              const sigQuestion = parqList.find(
                (q) => (q.type as string) === "signature",
              );
              if (sigQuestion) {
                setParqSignature(data as ParqSignatureFile);
                setParq(sigQuestion.id, data as ParqSignatureFile);
              }
            }
            setSignatureModalOpen(false);
          } catch {
            setSignatureModalForFormInputId(null);
            setSignatureModalOpen(false);
          }
        }}
        onClose={() => {
          setSignatureModalForFormInputId(null);
          setSignatureModalOpen(false);
        }}
        profileName={
          [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
          "Profile"
        }
      />
    </div>
  );
}
