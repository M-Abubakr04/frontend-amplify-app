"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AccessType,
  CreateExercisePayload,
  EXERCISE_FORM_ACCESS_OPTIONS,
  EXERCISE_FORM_TITLE_MAX,
  EXERCISE_FORM_UNIT_OPTIONS,
  exerciseFormSchema,
  type ExerciseFormFieldErrors,
  type ExerciseFormProps,
  type UnitOption,
} from "@/types/exercise";
import { ExerciseFormSelectField } from "@/components/exercises/exercise-form-select-field";
import { useDictionary } from "@/hooks/use-exercises";
import { toast } from "sonner";
import { ArrowLeft, Globe, Play, Upload, X } from "lucide-react";
import { ResponsiveModalFooter } from "../ui/responsive-modal";
import { getEmbedUrl } from "@/lib/media-utils";
import { apiClient } from "@/lib/api-client";

export type { ExerciseFormProps } from "@/types/exercise";

// ── component ──────────────────────────────────────────────────────────────────

export function ExerciseForm({
  mode,
  initialData,
  onSubmit,
  isSubmitting = false,
  onCancel,
  duplicateId,
}: ExerciseFormProps) {
  const router = useRouter();
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const { data: dictionaryData } = useDictionary();

  const mapVariablesToUnits = (vars: string[] | undefined): UnitOption[] => {
    if (!vars) return [];
    return vars
      .map((v) => EXERCISE_FORM_UNIT_OPTIONS.find((u) => u.id === v))
      .filter((u): u is UnitOption => !!u);
  };

  // ── state ──────────────────────────────────────────────────────────────────
  const [title, setTitle] = useState(
    duplicateId
      ? `${initialData?.title ?? ""} - duplicate`
      : (initialData?.title ?? ""),
  );
  const [access, setAccess] = useState<AccessType>(initialData?.access ?? "myself");
  const [selectedUnits, setSelectedUnits] = useState<UnitOption[]>(
    mapVariablesToUnits(initialData?.variables),
  );
  const [bodySegmentId, setBodySegmentId] = useState<number | null>(
    initialData?.body_segment?.id ?? null,
  );
  const [muscleId, setMuscleId] = useState<number | null>(
    initialData?.muscle?.id ?? null,
  );
  const [equipmentId, setEquipmentId] = useState<number | null>(
    initialData?.equipment?.id ?? null,
  );
  const [mechanicsId, setMechanicsId] = useState<number | null>(
    initialData?.mechanic?.id ?? null,
  );
  const [forceId, setForceId] = useState<number | null>(initialData?.force?.id ?? null);
  const [instructions, setInstructions] = useState(initialData?.instructions ?? "");
  const [isVideoShare, setIsVideoShare] = useState(!!initialData?.is_video_share);
  const [videoPlatform, setVideoPlatform] = useState<"" | "youtube" | "vimeo">(
    initialData?.video_type ?? "",
  );
  const [videoUrl, setVideoUrl] = useState(initialData?.video_source ?? "");
  const [videoSource, setVideoSource] = useState(initialData?.video_source_text ?? "");
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(
    initialData?.video_source_preview ?? null,
  );
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<ExerciseFormFieldErrors>({});

  useEffect(() => {
    if (!screenshotPreview) return;

    // already local (user just uploaded) or already blob
    if (
      screenshotPreview.startsWith("blob:") ||
      screenshotPreview.startsWith("data:")
    ) {
      return;
    }

    let mounted = true;
    let blobUrl: string | null = null;

    const fetchPreview = async () => {
      try {
        const clean = screenshotPreview.startsWith("/")
          ? screenshotPreview.slice(1)
          : screenshotPreview;

        const res = await apiClient.get(clean, {
          responseType: "blob",
        });

        blobUrl = URL.createObjectURL(res.data as Blob);

        if (mounted) {
          setScreenshotPreview(blobUrl);
        }
      } catch {
        // leave as is
      }
    };

    fetchPreview();

    return () => {
      mounted = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [screenshotPreview]);

  // ── derived ────────────────────────────────────────────────────────────────
  const bodySegmentOptions = dictionaryData?.body_segments ?? [];
  const muscleOptions = dictionaryData?.muscles ?? [];
  const equipmentOptions = dictionaryData?.equipment ?? [];
  const mechanicsOptions = dictionaryData?.mechanics ?? [];
  const forceOptions = dictionaryData?.forces ?? [];
  const embedUrl = getEmbedUrl(videoPlatform, videoUrl);

  // ── handlers ───────────────────────────────────────────────────────────────
  const toggleUnit = (unit: UnitOption) => {
    setSelectedUnits((prev) =>
      prev.some((u) => u.id === unit.id)
        ? prev.filter((u) => u.id !== unit.id)
        : [...prev, unit],
    );
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Max image size is 5MB");
      return;
    }
    setScreenshotFile(file);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const validate = (): boolean => {
    const result = exerciseFormSchema.safeParse({
      title,
      videoPlatform,
      videoUrl,
      selectedUnits,
    });
    if (result.success) {
      setErrors({});
      return true;
    }
    const newErrors: ExerciseFormFieldErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof ExerciseFormFieldErrors;
      if (!newErrors[field]) newErrors[field] = issue.message;
    }
    Object.values(newErrors).forEach((msg) => toast.error(msg));
    setErrors(newErrors);
    return false;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const payload: CreateExercisePayload = {
      title: title.trim(),
      access,
      variables: selectedUnits.map((u) => u.id),
      is_video_share: isVideoShare,
      ...(bodySegmentId && { body_segment_id: bodySegmentId }),
      ...(muscleId && { muscle_id: muscleId }),
      ...(equipmentId && { equipment_id: equipmentId }),
      ...(mechanicsId && { mechanic_id: mechanicsId }),
      ...(forceId && { force_id: forceId }),
      ...(instructions.trim() && { instructions: instructions.trim() }),
      ...(videoPlatform && { video_type: videoPlatform }),
      ...(videoUrl.trim() && { video_source: videoUrl.trim() }),
      ...(videoSource.trim() && { video_source_text: videoSource.trim() }),
    };
    await onSubmit(payload, screenshotFile);
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className={`flex flex-col ${onCancel ? "max-h-[75vh]" : "flex-1 pb-20 lg:pb-0"}`}
    >
      {/* Body */}
      <div
        className={`flex flex-col gap-6 p-4 sm:p-6 ${onCancel ? "min-h-0 flex-1 overflow-y-auto" : ""}`}
      >
        {/* Header */}
        <div className="flex items-center gap-3">
          {!onCancel && (
            <button
              onClick={() => router.push("/exercises")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {mode === "create" ? "Create Exercise" : "Edit Exercise"}
            </h1>
            <p className="truncate text-xs text-slate-500">
              {mode === "create"
                ? "Fill in the details to add a new exercise."
                : "Update the exercise details below."}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* ── Left column ── */}
          <div className="flex flex-col gap-5">
            {/* Basic Info */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-800">Basic Info</h2>
              </div>
              <div className="flex flex-col gap-5">
                {/* Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-500">
                      Exercise Name <span className="text-rose-500">*</span>
                    </label>
                    <span
                      className={`text-xs ${title.length > EXERCISE_FORM_TITLE_MAX ? "text-rose-500" : "text-slate-400"}`}
                    >
                      {title.length}/{EXERCISE_FORM_TITLE_MAX}
                    </span>
                  </div>
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setErrors((p) => ({ ...p, title: undefined }));
                    }}
                    maxLength={EXERCISE_FORM_TITLE_MAX}
                    placeholder="e.g. Barbell Back Squat"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 ${
                      errors.title
                        ? "border-red-400 focus:border-red-400"
                        : "border-slate-200 focus:border-blue-500"
                    }`}
                  />
                  {errors.title && (
                    <p className="text-xs text-red-500">{errors.title}</p>
                  )}
                </div>

                {/* Access */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">Access</label>
                  <select
                    value={access}
                    onChange={(e) => setAccess(e.target.value as AccessType)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  >
                    {EXERCISE_FORM_ACCESS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Classification */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-800">Classification</h2>
              </div>
              <div className="flex flex-col gap-4">
                {/* Units of Measure */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500">
                    Units of Measure <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EXERCISE_FORM_UNIT_OPTIONS.map((unit) => {
                      const active = selectedUnits.some((u) => u.id === unit.id);
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => toggleUnit(unit)}
                          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                            active
                              ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                              : "border border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {unit.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ExerciseFormSelectField
                  label="Body Segment"
                  value={bodySegmentId}
                  onChange={setBodySegmentId}
                  options={bodySegmentOptions}
                  placeholder="— Select —"
                />

                <ExerciseFormSelectField
                  label="Primary Muscle"
                  value={muscleId}
                  onChange={setMuscleId}
                  options={muscleOptions}
                  placeholder="— Select —"
                />

                <ExerciseFormSelectField
                  label="Equipment"
                  value={equipmentId}
                  onChange={setEquipmentId}
                  options={equipmentOptions}
                  placeholder="— Select —"
                />

                <div className="grid grid-cols-2 gap-3">
                  <ExerciseFormSelectField
                    label="Mechanics"
                    value={mechanicsId}
                    onChange={setMechanicsId}
                    options={mechanicsOptions}
                    placeholder="— Select —"
                  />
                  <ExerciseFormSelectField
                    label="Force"
                    value={forceId}
                    onChange={setForceId}
                    options={forceOptions}
                    placeholder="— Select —"
                  />
                </div>
              </div>
            </div>

            {/* Instructions */}
            <div className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-800">Instructions</h2>
                </div>
                <span className="text-xs text-slate-400">
                  {instructions.length} chars
                </span>
              </div>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Describe how to perform this exercise step by step..."
                className="flex-1 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {/* ── Right column ── */}
          <div className="flex flex-col gap-5">
            {/* Video */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-800">Video</h2>
              </div>
              <div className="flex flex-col gap-4">
                {/* Preview */}
                <div
                  className="relative w-full overflow-hidden rounded-xl bg-slate-900"
                  style={{ paddingBottom: "56.25%" }}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    {embedUrl ? (
                      <iframe
                        key={embedUrl}
                        src={embedUrl}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
                          <Play className="h-6 w-6 translate-x-0.5 text-white/40" />
                        </div>
                        <p className="text-xs text-white/40">
                          Select a platform and enter a URL
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Platform pills */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">Platform</label>
                  <div className="flex gap-2">
                    {(["", "youtube", "vimeo"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setVideoPlatform(p);
                          setVideoUrl("");
                          setErrors((prev) => ({ ...prev, videoUrl: undefined }));
                        }}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                          videoPlatform === p
                            ? p === ""
                              ? "bg-slate-700 text-white"
                              : p === "youtube"
                                ? "bg-red-600 text-white shadow-sm shadow-red-600/30"
                                : "bg-sky-600 text-white shadow-sm shadow-sky-600/30"
                            : "border border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {p === "" ? "None" : p === "youtube" ? "YouTube" : "Vimeo"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">
                    Video URL
                  </label>
                  <input
                    value={videoUrl}
                    onChange={(e) => {
                      setVideoUrl(e.target.value);
                      setErrors((p) => ({ ...p, videoUrl: undefined }));
                    }}
                    placeholder={
                      videoPlatform === "youtube"
                        ? "https://youtube.com/watch?v=..."
                        : videoPlatform === "vimeo"
                          ? "https://vimeo.com/..."
                          : "Select a platform first"
                    }
                    disabled={!videoPlatform}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 ${
                      errors.videoUrl
                        ? "border-red-400 focus:border-red-400"
                        : "border-slate-200 focus:border-blue-500"
                    }`}
                  />
                  {errors.videoUrl && (
                    <p className="text-xs text-red-500">{errors.videoUrl}</p>
                  )}
                </div>

                {/* Source label */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">
                    Source Label{" "}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    value={videoSource}
                    onChange={(e) => setVideoSource(e.target.value)}
                    disabled={!videoPlatform}
                    placeholder="e.g. Coach John's Tutorial"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            {/* Screenshot */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-800">Screenshot</h2>
              </div>
              <div className="flex flex-col gap-3">
                <div
                  className="relative w-full cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-blue-300 hover:bg-blue-50/30"
                  style={{ paddingBottom: "56.25%" }}
                  onClick={() => screenshotInputRef.current?.click()}
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    {screenshotPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={screenshotPreview}
                        alt="Screenshot preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                          <Upload className="h-5 w-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-600">
                            Click to upload
                          </p>
                          <p className="text-xs text-slate-400">
                            PNG, JPG, GIF up to 5MB
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  {screenshotPreview && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setScreenshotPreview(null);
                        setScreenshotFile(null);
                      }}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-md transition-colors hover:bg-white hover:text-rose-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <input
                  ref={screenshotInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleScreenshotUpload}
                />

                {/* Share toggle */}
                <button
                  type="button"
                  onClick={() => setIsVideoShare((v) => !v)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 transition-all ${
                    isVideoShare
                      ? "border-blue-200 bg-blue-50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Globe
                      className={`h-4 w-4 ${isVideoShare ? "text-blue-600" : "text-slate-400"}`}
                    />
                    <div className="text-left">
                      <p
                        className={`text-sm font-medium ${isVideoShare ? "text-blue-700" : "text-slate-700"}`}
                      >
                        Share with community
                      </p>
                      <p className="text-xs text-slate-400">
                        Make this exercise visible to other users
                      </p>
                    </div>
                  </div>
                  {/* Toggle switch */}
                  <div
                    className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${isVideoShare ? "bg-blue-600" : "bg-slate-200"}`}
                  >
                    <div
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${isVideoShare ? "translate-x-4" : "translate-x-0.5"}`}
                    />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Action bar (fixed on mobile in page mode; always static in modal mode) ── */}
      <ResponsiveModalFooter className="flex-row gap-3 p-3">
        <button
          type="button"
          onClick={() => (onCancel ? onCancel() : router.push("/exercises"))}
          disabled={isSubmitting}
          className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-medium md:flex-none md:px-4"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
        >
          {isSubmitting
            ? mode === "edit"
              ? "Saving..."
              : "Creating..."
            : mode === "edit"
              ? "Save Changes"
              : "Create Exercise"}
        </button>
      </ResponsiveModalFooter>
    </div>
  );
}
