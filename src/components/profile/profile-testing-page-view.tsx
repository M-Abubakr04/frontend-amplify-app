"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Settings,
  Save,
  ChevronDown,
  CalendarDays,
  ClipboardList,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  useAssessments,
  useAssessmentFormFields,
  useSubmitTestingForm,
} from "@/hooks/use-testing";
import type { AssessmentItem } from "@/types/metrics";
import { cn } from "@/lib/utils";
import {
  todayStr,
  inputDateToApi,
  apiDateToInput,
  formatShortDate,
} from "@/lib/date-utils";
import { AssessmentInputTableSection } from "@/components/testing/assessment-input-table-section";
import { AssessmentAnotherTableSection } from "@/components/testing/assessment-another-table-section";
import { UpdateMetricsModal } from "@/components/testing/update-metrics-modal";

export function ProfileIdTestingPageView() {
  const params = useParams();
  const router = useRouter();
  const rawId = params?.id as string | undefined;
  const profileId = rawId ? Number(rawId) : null;

  // ── Assessment tabs ───────────────────────────────────────────────────────
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [activeAssessment, setActiveAssessment] = useState<string | null>(null);
  const [activeAssessmentTitle, setActiveAssessmentTitle] = useState("");

  // ── Form state ────────────────────────────────────────────────────────────
  const [testDate, setTestDate] = useState(todayStr());
  const [formData, setFormData] = useState<Record<string, Record<string, string>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── UI state ──────────────────────────────────────────────────────────────
  const [updateMetricsOpen, setUpdateMetricsOpen] = useState(false);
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

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: assessmentList, isLoading: assessmentsLoading } =
    useAssessments(profileId);

  const { data: formFields, isLoading: fieldsLoading } = useAssessmentFormFields(
    profileId,
    activeAssessment,
    !!activeAssessment,
  );

  const submitMutation = useSubmitTestingForm(profileId);

  // Seed tabs on first load
  useEffect(() => {
    if (!assessmentList || assessmentList.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAssessments(assessmentList);
    setActiveAssessment(assessmentList[0].name);
    setActiveAssessmentTitle(assessmentList[0].title);
  }, [assessmentList]);

  // Reset form when switching assessment
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData({});
    setErrors({});
  }, [activeAssessment]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleFieldChange = (category: string, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [category]: { ...(prev[category] ?? {}), [field]: value },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${category}.${field}`];
      return next;
    });
  };

  const selectAssessment = (a: AssessmentItem) => {
    setActiveAssessment(a.name);
    setActiveAssessmentTitle(a.title);
  };

  const validate = (): boolean => {
    if (!formFields) return true;
    const newErrors: Record<string, string> = {};

    for (const group of formFields.inputs ?? []) {
      for (const field of group.field_list) {
        if (!field.rules) continue;
        const val = formData[field.category]?.[field.name] ?? "";
        if (!val || val === "" || val === "00:00:00") continue;

        const { type, min, max } = field.rules;

        if (type === "integer") {
          const n = parseInt(val, 10);
          if (isNaN(n) || parseFloat(val) !== n) {
            newErrors[`${field.category}.${field.name}`] = "Must be a whole number";
          } else if (min !== undefined && n < min) {
            newErrors[`${field.category}.${field.name}`] = `Min value: ${min}`;
          } else if (max !== undefined && n > max) {
            newErrors[`${field.category}.${field.name}`] = `Max value: ${max}`;
          }
        } else if (type === "decimal") {
          const n = parseFloat(val);
          if (isNaN(n)) {
            newErrors[`${field.category}.${field.name}`] = "Must be a valid number";
          } else if (min !== undefined && n < min) {
            newErrors[`${field.category}.${field.name}`] = `Min value: ${min}`;
          } else if (max !== undefined && n > max) {
            newErrors[`${field.category}.${field.name}`] = `Max value: ${max}`;
          }
        } else if (type === "time") {
          if (!/^\d{2}:\d{2}:\d{2}$/.test(val)) {
            newErrors[`${field.category}.${field.name}`] = "Format: HH:MM:SS";
          }
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fieldTypeMap = (): Record<string, "integer" | "decimal" | "time" | "other"> => {
    const map: Record<string, "integer" | "decimal" | "time" | "other"> = {};
    for (const group of formFields?.inputs ?? []) {
      for (const field of group.field_list) {
        const type = field.rules?.type;
        map[`${field.category}.${field.name}`] =
          type === "integer" || type === "decimal" || type === "time" ? type : "other";
      }
    }
    return map;
  };

  const buildPayload = (): Record<string, unknown> => {
    const payload: Record<string, unknown> = { testDate };
    const typeMap = fieldTypeMap();

    for (const [category, fields] of Object.entries(formData)) {
      const cleaned: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(fields)) {
        if (val === "" || val === "00:00:00") continue;
        const fieldType = typeMap[`${category}.${key}`];
        if (fieldType === "integer") {
          cleaned[key] = parseInt(val, 10);
        } else if (fieldType === "decimal") {
          cleaned[key] = parseFloat(val);
        } else {
          cleaned[key] = val;
        }
      }
      if (Object.keys(cleaned).length > 0) payload[category] = cleaned;
    }

    return payload;
  };

  const handleSave = (continueToGoals: boolean) => {
    if (!validate()) return;
    submitMutation.mutate(buildPayload(), {
      onSuccess: () => {
        if (continueToGoals) {
          router.push(`/profile/${rawId}/goals`);
        } else {
          setFormData({});
          setErrors({});
        }
      },
    });
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (assessmentsLoading) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">Loading assessments…</p>
      </div>
    );
  }

  if (!assessmentsLoading && assessments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <ClipboardList className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            No assessments available
          </p>
          <p className="text-xs text-slate-500">
            Contact your administrator to enable testing.
          </p>
        </div>
      </div>
    );
  }

  const displayDate = formatShortDate(apiDateToInput(testDate));

  return (
    <div className="mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Header ── */}
      <div className="mb-8 flex flex-col gap-4">
        {/* Assessment tabs */}
        <div className="no-scrollbar overflow-x-auto">
          <div className="flex w-max gap-1 rounded-xl bg-slate-100/80 p-1">
            {assessments.map((a) => (
              <button
                key={a.name}
                type="button"
                onClick={() => selectAssessment(a)}
                className={cn(
                  "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200",
                  activeAssessment === a.name
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900",
                )}
              >
                {a.title}
              </button>
            ))}
          </div>
        </div>

        {/* Controls row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {/* Date filter */}
            <div className="relative" ref={filterBtnRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50"
              >
                <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{displayDate}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform",
                    filterOpen && "rotate-180",
                  )}
                />
              </button>
              {filterOpen && (
                <div
                  role="dialog"
                  aria-label="Test date filter"
                  className="absolute left-0 top-full z-50 mt-2 min-w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5"
                >
                  <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Test Date
                    </p>
                  </div>
                  <div className="p-3">
                    <input
                      type="date"
                      value={apiDateToInput(testDate)}
                      onChange={(e) => {
                        if (e.target.value) setTestDate(inputDateToApi(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div className="border-t border-slate-100 px-3 pb-3">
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

            {/* Update Metrics */}
            <button
              type="button"
              onClick={() => setUpdateMetricsOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
            >
              <Settings className="h-4 w-4" />
              Update Metrics
            </button>
          </div>

          {/* Save buttons */}
          {formFields && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={submitMutation.isPending}
                className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
              >
                Save &amp; Refresh
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={submitMutation.isPending}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 hover:shadow-blue-300 disabled:opacity-50"
              >
                {submitMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save &amp; Continue
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Error banner ── */}
      {Object.keys(errors).length > 0 && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <p className="text-sm text-rose-700">
            Please fix the highlighted errors before saving.
          </p>
        </div>
      )}

      {/* ── Form body ── */}
      {fieldsLoading ? (
        <div className="flex min-h-80 flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
          <p className="text-sm text-slate-500">Loading form…</p>
        </div>
      ) : !formFields ? (
        <div className="flex min-h-80 flex-col items-center justify-center gap-3 text-center">
          <AlertCircle className="h-7 w-7 text-slate-300" />
          <p className="text-sm text-slate-400">
            No form fields configured for this assessment.
          </p>
        </div>
      ) : (
        <div className="space-y-6 pb-20">
          {formFields.inputs && formFields.inputs.length > 0 && (
            <div className="space-y-6">
              {formFields.inputs.map((group, idx) => (
                <AssessmentInputTableSection
                  key={idx}
                  group={group}
                  formData={formData}
                  errors={errors}
                  onChange={handleFieldChange}
                />
              ))}
            </div>
          )}

          {formFields.another && formFields.another.length > 0 && (
            <div className="space-y-6">
              {formFields.another.map((group, idx) => (
                <AssessmentAnotherTableSection
                  key={idx}
                  group={group}
                  formData={formData}
                  onChange={handleFieldChange}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Update Metrics modal ── */}
      <UpdateMetricsModal
        open={updateMetricsOpen}
        onOpenChange={setUpdateMetricsOpen}
        profileId={profileId}
        assessment={activeAssessment}
        assessmentTitle={activeAssessmentTitle}
      />
    </div>
  );
}
