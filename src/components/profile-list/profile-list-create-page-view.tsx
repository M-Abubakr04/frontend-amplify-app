"use client";

import {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  UserPlus,
  FileText,
} from "lucide-react";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";

import type {
  FormAnswer,
  ParQAnswer,
  ParQQuestion,
  ParqSignatureFile,
  UploadedPhoto,
} from "@/types/profiles";
import {
  useParQ,
  useCreateProfile,
  useUploadProfilePhoto,
  useSetProfilePhoto,
  useAccountForm,
  useAccountFormsList,
  useStoreForm,
} from "@/hooks/use-profiles-list";
import { useGroupsList } from "@/hooks/use-groups";
import { useUsersList } from "@/hooks/use-users";
import { addCrmMapping } from "@/hooks/use-crm";
import { SignatureModal } from "@/components/signature-modal";
import { dataUrlToFile } from "@/helpers/files";
import {
  readCrmProfileCreateSession,
  clearCrmProfileCreateSession,
  mapCrmSingleToProfileFormDefaults,
  type CrmProfileCreateSessionPayload,
} from "@/helpers/crm-create-from-list";
import {
  createProfileBaseTabs,
  createProfileBirthDays,
  createProfileBirthMonths,
  createProfileBirthYears,
  createProfileFormDefaults,
  createProfileSchema,
  type CreateProfileFormValues,
} from "@/types/create-profile-form";
import { buildProfileCreatePayload } from "@/helpers/profile-create-payload";
import { ParQQuestionRow } from "@/components/profile-list/par-q-question-row";
import { CreateProfileFormTab } from "@/components/profile-list/create-profile-form-tab";
import { DAYS, MONTHS, YEARS } from "@/lib/profile-form-utils";
import { NotepadEditor } from "../notes/NotepadEditor";

export function ProfileListCreatePageView() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScroll = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    updateScroll();
    el.addEventListener("scroll", updateScroll, { passive: true });
    const ro = new ResizeObserver(updateScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScroll);
      ro.disconnect();
    };
  }, [updateScroll]);
  const [parqAnswers, setParqAnswers] = useState<ParQAnswer[]>([]);
  const [parqSignature, setParqSignature] = useState<ParqSignatureFile | null>(null);
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [parqSkipModalOpen, setParqSkipModalOpen] = useState(false);
  const [pendingSubmitValues, setPendingSubmitValues] =
    useState<CreateProfileFormValues | null>(null);
  const [uploadedPhoto, setUploadedPhoto] = useState<UploadedPhoto | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<number, FormAnswer[]>>({});
  const [formSignatures, setFormSignatures] = useState<Record<number, string | null>>(
    {},
  );

  const { data: parqData, isLoading: parqLoading } = useParQ();
  const { data: groupsData } = useGroupsList();
  const { data: usersData } = useUsersList();
  const { data: formsListData } = useAccountFormsList();

  const createProfileForms = useMemo(
    () => formsListData?.forms?.filter((f) => f.page?.includes("create-profile")) ?? [],
    [formsListData?.forms],
  );

  const activeFormId =
    activeTab >= createProfileBaseTabs.length
      ? (createProfileForms[activeTab - createProfileBaseTabs.length]?.id ?? null)
      : null;

  const { data: activeFormData, isLoading: activeFormLoading } =
    useAccountForm(activeFormId);
  const createProfile = useCreateProfile();
  const uploadPhoto = useUploadProfilePhoto();
  const setProfilePhoto = useSetProfilePhoto();
  const storeForm = useStoreForm();

  const groups = groupsData?.data ?? [];
  const allUsers = usersData?.data ?? [];
  const users = allUsers
    .filter((u) => (u.role ?? u.type) === "staff")
    .sort((a, b) =>
      (a.name ?? `${a.first_name} ${a.last_name}`).localeCompare(
        b.name ?? `${b.first_name} ${b.last_name}`,
      ),
    );

  const form = useForm<CreateProfileFormValues>({
    resolver: zodResolver(createProfileSchema),
    defaultValues: createProfileFormDefaults,
  });

  const crmCreatePendingRef = useRef<CrmProfileCreateSessionPayload | null>(null);
  useLayoutEffect(() => {
    const s = readCrmProfileCreateSession();
    if (!s) return;
    crmCreatePendingRef.current = s;
    const patch = mapCrmSingleToProfileFormDefaults(
      (s.single ?? {}) as Record<string, unknown>,
    );
    form.reset({
      ...createProfileFormDefaults,
      ...patch,
    } as CreateProfileFormValues);
    const crmEmail = patch.email;
    if (typeof crmEmail === "string" && crmEmail.includes("@")) {
      // RHF + zodResolver can fail to bind `email` on the same tick as `reset` for some CRM payloads.
      queueMicrotask(() => {
        form.setValue("email", crmEmail.trim(), {
          shouldValidate: false,
          shouldDirty: false,
          shouldTouch: false,
        });
      });
    }
    toast.message("GMS profile loaded — review fields, then save.");
    // One-shot per mount; avoid [form] — unstable reference can re-run and fight user input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const watchGroups = form.watch("groups");
  const watchStaffs = form.watch("staffs");
  const watchMeasurement = form.watch("measurement_system");
  const primaryGroupOptions =
    watchGroups?.map((id) => groups.find((g) => g.id === id)).filter(Boolean) ?? [];

  const groupOptions = groups.map((g) => ({ id: g.id, title: g.name }));
  const staffOptions = users.map((u) => ({
    id: u.id,
    title: `${u.first_name} ${u.last_name}`,
  }));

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

  // Ensure signature inputs are always present in formAnswers with value null when not signed,
  // so submit sends the field with value null for dynamic form tabs.
  useEffect(() => {
    if (!activeFormId || !activeFormData?.data?.inputs) return;
    const sigInputs = (
      activeFormData.data.inputs as { id: number; type?: string }[]
    ).filter((i) => i.type === "signature");
    if (sigInputs.length === 0) return;
    setFormAnswers((prev) => {
      const current = prev[activeFormId] ?? [];
      const next = [...current];
      let changed = false;
      for (const sig of sigInputs) {
        const existing = next.find((a) => a.input_id === sig.id);
        if (!existing) {
          next.push({ input_id: sig.id, value: null });
          changed = true;
        }
      }
      if (!changed) return prev;
      return { ...prev, [activeFormId]: next };
    });
  }, [activeFormId, activeFormData?.data?.inputs]);

  const doSubmit = useCallback(
    (values: CreateProfileFormValues) => {
      const photoPath = uploadedPhoto?.thumbnail_path ?? uploadedPhoto?.path;
      const payload = buildProfileCreatePayload(
        values,
        parqAnswers,
        parqSignature,
        photoPath,
      );
      createProfile.mutate(payload, {
        onSuccess: async (res) => {
          const profileId = res?.data?.id;
          if (!profileId) {
            toast.error("Profile created but ID not returned");
            return;
          }

          const pendingCrm = crmCreatePendingRef.current;
          crmCreatePendingRef.current = null;
          clearCrmProfileCreateSession();

          if (pendingCrm) {
            try {
              await addCrmMapping(
                pendingCrm.accountId,
                pendingCrm.crmIdentifier,
                "profiles",
                {
                  internal_id: profileId,
                  external_id: pendingCrm.externalId,
                },
              );
            } catch {
              toast.error(
                "Profile saved but GMS mapping failed — add it under Account → GMS.",
              );
            }
          }

          const promises: Promise<unknown>[] = [];

          if (uploadedPhoto?.id) {
            promises.push(
              setProfilePhoto
                .mutateAsync({ profileId, fileId: uploadedPhoto.id })
                .catch(() => {
                  toast.error("Photo could not be set");
                }),
            );
          }

          for (const form of createProfileForms) {
            const formId = form.id;
            const answers = formAnswers[formId];
            if (answers && answers.length > 0) {
              // Send all answers including signature with value null when no signature given
              promises.push(
                storeForm
                  .mutateAsync({
                    profileId,
                    formId,
                    answers,
                  })
                  .catch(() => {
                    toast.error(`${form.name || "Form"} could not be saved`);
                  }),
              );
            }
          }

          await Promise.allSettled(promises);
          toast.success("Profile created");
          router.push("/profile-list");
        },
        onError: (err: Error) => {
          const ax = err as {
            response?: { data?: { errors?: Record<string, string[]> } };
          };
          const errors = ax?.response?.data?.errors;
          if (errors && typeof errors === "object") {
            for (const [field, msgs] of Object.entries(errors)) {
              const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
              form.setError(field as keyof CreateProfileFormValues, { message: msg });
            }
          }
        },
      });
    },
    [
      parqAnswers,
      parqSignature,
      uploadedPhoto,
      createProfileForms,
      formAnswers,
      createProfile,
      setProfilePhoto,
      storeForm,
      router,
      form,
    ],
  );

  const handleSubmit = form.handleSubmit((values) => {
    if (parqAnswers.length === 0 && parqList.length > 0) {
      setPendingSubmitValues(values);
      setParqSkipModalOpen(true);
      return;
    }
    doSubmit(values);
  });

  const confirmParqSkip = () => {
    if (pendingSubmitValues) {
      doSubmit(pendingSubmitValues);
      setPendingSubmitValues(null);
      setParqSkipModalOpen(false);
    }
  };

  const parqList: ParQQuestion[] = Array.isArray(parqData?.data) ? parqData.data : [];

  return (
    <div className="">
      <div className="relative z-0 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/profile-list"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                aria-label="Back to profile list"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                  Create Profile
                </h1>
                <p className="text-xs text-slate-500">
                  Add a new profile with info, PAR-Q, and notepad.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            <div className="relative min-w-0 flex-1">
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
                {[
                  ...createProfileBaseTabs,
                  ...createProfileForms.map((f, idx) => ({
                    id: createProfileBaseTabs.length + idx,
                    label: f.tab_name || f.name,
                    icon: FileText,
                  })),
                ].map((t) => (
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

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8">
              {activeTab === 0 && (
                <div className="mx-auto space-y-6">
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
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                          <label className="text-sm font-medium text-slate-700">
                            Sex *
                          </label>
                          <select
                            {...form.register("gender")}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          >
                            <option value="">Year</option>
                            {YEARS.map((y) => (
                              <option key={y} value={y}>
                                {y}
                              </option>
                            ))}
                          </select>
                        </div>
                        {(form.formState.errors.birthday_year ||
                          form.formState.errors.birthday_month ||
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
                              {...form.register("heightFt", {
                                valueAsNumber: true,
                                onChange: (e) => {
                                  const v =
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value);
                                  if (typeof v === "number") {
                                    const c = Math.min(8, Math.max(1, v));
                                    if (c !== v) form.setValue("heightFt", c);
                                  }
                                },
                              })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-700">
                              Height (in) *
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={11}
                              {...form.register("heightIn", {
                                valueAsNumber: true,
                                onChange: (e) => {
                                  const v =
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value);
                                  if (typeof v === "number") {
                                    const c = Math.min(11, Math.max(0, v));
                                    if (c !== v) form.setValue("heightIn", c);
                                  }
                                },
                              })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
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
                            {...form.register("heightM", {
                              valueAsNumber: true,
                              onChange: (e) => {
                                const v =
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value);
                                if (typeof v === "number") {
                                  const c = Math.min(3, Math.max(1, v));
                                  if (c !== v) form.setValue("heightM", c);
                                }
                              },
                            })}
                            className="w-full max-w-[120px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                      )}
                      {form.formState.errors.heightFt && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.heightFt.message}
                        </p>
                      )}
                      {form.formState.errors.heightM && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.heightM.message}
                        </p>
                      )}

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            Email
                          </label>
                          <input
                            type="email"
                            {...form.register("email")}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                          {form.formState.errors.email && (
                            <p className="text-sm text-red-600">
                              {form.formState.errors.email.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            Phone
                          </label>
                          <input
                            {...form.register("phone_number")}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <MultiSelectDropdown
                          label="Groups"
                          placeholder="Select groups..."
                          options={groupOptions}
                          selected={watchGroups}
                          onChange={(selected) => {
                            form.setValue("groups", selected);
                            if (selected.length === 1)
                              form.setValue("primary_group", selected[0]!);
                            else if (selected.length <= 1)
                              form.setValue("primary_group", null);
                          }}
                        />
                        <MultiSelectDropdown
                          label="Staff"
                          placeholder="Select staff..."
                          options={staffOptions}
                          selected={watchStaffs}
                          onChange={(selected) => form.setValue("staffs", selected)}
                        />
                        {primaryGroupOptions.length > 1 && (
                          <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-700">
                              Primary Group *
                            </label>
                            <select
                              {...form.register("primary_group", {
                                valueAsNumber: true,
                              })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                            {form.formState.errors.primary_group && (
                              <p className="text-sm text-red-600">
                                {form.formState.errors.primary_group.message}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                          Client access
                        </label>
                        <div className="flex flex-wrap gap-6">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="radio"
                              value="1"
                              {...form.register("client_access")}
                              className="border-slate-300 text-blue-600 focus:ring-blue-500"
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
                              className="border-slate-300 text-blue-600 focus:ring-blue-500"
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
                            type="number"
                            inputMode="numeric"
                            {...form.register("inbody_user_token", {
                              setValueAs: (v) => (v === "" ? "" : String(v)),
                            })}
                            placeholder="InBody user token"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-medium text-slate-700">
                            Styku Email
                          </label>
                          <input
                            type="email"
                            {...form.register("styku_email")}
                            placeholder="Styku email"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                          {form.formState.errors.styku_email && (
                            <p className="text-sm text-red-600">
                              {form.formState.errors.styku_email.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: profile photo */}
                    <div className="flex flex-col items-center justify-start gap-3 pt-2">
                      <label className="text-sm font-medium text-slate-700">
                        Profile Photo
                      </label>
                      {photoPreviewUrl || uploadedPhoto ? (
                        <div className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element -- blob preview URL */}
                          <img
                            src={photoPreviewUrl ?? undefined}
                            alt="Profile"
                            className="h-36 w-36 rounded-full border-2 border-slate-200 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setUploadedPhoto(null);
                              setPhotoPreviewUrl(null);
                              if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
                            }}
                            className="absolute -right-1 -top-1 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                            aria-label="Remove photo"
                          >
                            <span className="text-xs">×</span>
                          </button>
                        </div>
                      ) : (
                        <label className="flex h-36 w-36 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100">
                          <UserPlus className="h-8 w-8" />
                          <span className="mt-1 text-xs">Upload</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png"
                            className="hidden"
                            disabled={uploadPhoto.isPending}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              if (file.size > 6 * 1024 * 1024) {
                                toast.error("File size should not exceed 6MB");
                                return;
                              }
                              uploadPhoto.mutate(file, {
                                onSuccess: (data) => {
                                  setUploadedPhoto({
                                    id: data.id,
                                    path: data.path,
                                    thumbnail_path: data.thumbnail_path,
                                  });
                                  setPhotoPreviewUrl(URL.createObjectURL(file));
                                },
                                onError: () => toast.error("Upload failed"),
                              });
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                      {uploadPhoto.isPending && (
                        <p className="flex items-center gap-1 text-sm text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Uploading…
                        </p>
                      )}
                      <p className="text-xs text-slate-500">
                        JPG, JPEG or PNG. Max 6MB. Min 100×100px.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 1 && (
                <div className="mx-auto  space-y-6">
                  <h3 className="text-lg font-semibold text-slate-900">PAR-Q</h3>
                  {parqLoading ? (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading questions…
                    </div>
                  ) : parqList.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No PAR-Q questions configured.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {parqList.map((item, index) => (
                        <ParQQuestionRow
                          key={item.id}
                          item={item}
                          index={index}
                          value={
                            parqAnswers.find((a) => a.parq_id === item.id)?.value ??
                            null
                          }
                          onChange={(v) => setParq(item.id, v)}
                          signature={parqSignature}
                          onSetSignature={() => setSignatureModalOpen(true)}
                          onClearSignature={() => {
                            setParqSignature(null);
                            setParq(item.id, null);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 2 && (
                <div className="mx-auto space-y-4">
                  <h3 className="text-lg font-semibold text-slate-900">Notepad</h3>
                  <NotepadEditor
                    initialText={form.getValues("notepad_text") ?? ""}
                    onSave={(text) => form.setValue("notepad_text", text)}
                    isSaving={false}
                    hideSave
                  />
                </div>
              )}

              {activeTab >= createProfileBaseTabs.length && (
                <>
                  {activeFormLoading ? (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading form…
                    </div>
                  ) : activeFormData?.data ? (
                    <CreateProfileFormTab
                      formData={activeFormData.data}
                      formId={activeFormId!}
                      answers={formAnswers[activeFormId!] ?? []}
                      signature={formSignatures[activeFormId!] ?? null}
                      setAnswers={(answers) => {
                        setFormAnswers((prev) => ({
                          ...prev,
                          [activeFormId!]: answers,
                        }));
                      }}
                      setSignature={(sig) => {
                        setFormSignatures((prev) => ({
                          ...prev,
                          [activeFormId!]: sig,
                        }));
                      }}
                      onOpenSignatureModal={() => setSignatureModalOpen(true)}
                    />
                  ) : (
                    <p className="text-sm text-slate-500">Form not found.</p>
                  )}
                </>
              )}
            </div>

            <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-4 md:px-8">
              <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
                {activeTab <
                createProfileBaseTabs.length + createProfileForms.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(activeTab + 1)}
                    className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : null}
                <button
                  type="submit"
                  disabled={createProfile.isPending}
                  className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-500 disabled:opacity-60"
                >
                  {createProfile.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating…
                    </>
                  ) : (
                    "Create Profile"
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <SignatureModal
        key={signatureModalOpen ? "open" : "closed"}
        open={signatureModalOpen}
        onSave={async (dataUrl) => {
          const file = dataUrlToFile(dataUrl);
          try {
            const data = await uploadPhoto.mutateAsync(file);
            if (activeTab === 1) {
              const sigId = parqList.find((q) => q.type === "signature")?.id ?? 9;
              setParqSignature(data);
              setParq(sigId, data);
            } else if (activeTab >= createProfileBaseTabs.length && activeFormId) {
              setFormSignatures((prev) => ({
                ...prev,
                [activeFormId]: dataUrl,
              }));
              const sigInput = activeFormData?.data?.inputs?.find(
                (i) => i.type === "signature",
              );
              if (sigInput) {
                setFormAnswers((prev) => {
                  const formAnswers = prev[activeFormId] ?? [];
                  const existing = formAnswers.findIndex(
                    (a) => a.input_id === sigInput.id,
                  );
                  const value = data.id;
                  if (existing >= 0) {
                    const updated = [...formAnswers];
                    updated[existing] = {
                      input_id: sigInput.id,
                      value,
                    };
                    return { ...prev, [activeFormId]: updated };
                  }
                  return {
                    ...prev,
                    [activeFormId]: [...formAnswers, { input_id: sigInput.id, value }],
                  };
                });
              }
            }
            setSignatureModalOpen(false);
          } catch {
            toast.error("Signature upload failed");
          }
        }}
        onClose={() => setSignatureModalOpen(false)}
        profileName={`${form.watch("first_name")} ${form.watch("last_name")}`.trim()}
      />

      {parqSkipModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h4 className="text-lg font-semibold text-slate-900">PAR-Q</h4>
            <p className="mt-2 text-sm text-slate-600">
              Save the profile without PAR-Q information?
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setParqSkipModalOpen(false);
                  setPendingSubmitValues(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmParqSkip}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
