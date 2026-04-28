"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import {
  fetchExternals,
  fetchExternalById,
  createProfileWithDisabledValidation,
  addCrmMapping,
} from "@/hooks/use-crm";
import {
  extractCreatedProfileIdFromCrmApi,
  getExternalDisplayName,
  normalizeCrmProfileBirthday,
  normalizeCrmProfileGender,
} from "@/helpers/crm";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";
import type { CreateProfilesFromCrmModalProps, CrmProfileOption } from "@/types/crm";
import { CRM_CREATE_PROFILES_ALL_OPTION_ID } from "@/types/crm";

export type { CreateProfilesFromCrmModalProps, CrmProfileOption } from "@/types/crm";

export function CreateProfilesFromCrmModal({
  open,
  onOpenChange,
  crm,
  accountId,
  onSuccess,
}: CreateProfilesFromCrmModalProps) {
  const crmIdentifier = crm.name || crm.id;
  const [options, setOptions] = useState<CrmProfileOption[]>([]);
  const [selectedExternalIds, setSelectedExternalIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<"select" | "processing">("select");
  const [processed, setProcessed] = useState(0);
  const [createdCount, setCreatedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [failedItems, setFailedItems] = useState<string[]>([]);

  const dropdownOptions = useMemo(
    () => [
      { id: CRM_CREATE_PROFILES_ALL_OPTION_ID, title: "All" },
      ...options.map((option, idx) => ({
        id: idx + 1,
        title: option.label,
      })),
    ],
    [options],
  );

  const optionIdToExternalId = useMemo(() => {
    const map = new Map<number, string>();
    options.forEach((option, idx) => {
      map.set(idx + 1, String(option.id));
    });
    return map;
  }, [options]);

  const externalIdToOptionId = useMemo(() => {
    const map = new Map<string, number>();
    options.forEach((option, idx) => {
      map.set(String(option.id), idx + 1);
    });
    return map;
  }, [options]);

  const selectedOptionIds = useMemo(() => {
    const selected = selectedExternalIds
      .map((externalId) => externalIdToOptionId.get(externalId))
      .filter((value): value is number => typeof value === "number");
    const allSelected = options.length > 0 && selected.length === options.length;
    return allSelected ? [CRM_CREATE_PROFILES_ALL_OPTION_ID, ...selected] : selected;
  }, [selectedExternalIds, externalIdToOptionId, options.length]);

  const selectedCount = selectedExternalIds.length;

  const loadOptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchExternals(accountId, crm.id, "profiles", {
        page: 1,
        limit: 1000,
      });
      const rows = (data.list ?? [])
        .filter((row) => !row.is_mapped)
        .map((row) => ({
          id: row.id,
          label: getExternalDisplayName(row),
          first_name: row.first_name,
          last_name: row.last_name,
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
      setOptions(rows);
    } catch {
      toast.error("Failed to load GMS profiles");
    } finally {
      setLoading(false);
    }
  }, [accountId, crm.id]);

  useEffect(() => {
    if (!open) return;
    loadOptions();
  }, [open, loadOptions]);

  useEffect(() => {
    if (!open) return;
    setSelectedExternalIds([]);
    setStep("select");
    setProcessed(0);
    setCreatedCount(0);
    setFailedCount(0);
    setFailedItems([]);
  }, [open]);

  const handleSelectionChange = (ids: number[]) => {
    const hadAll = selectedOptionIds.includes(CRM_CREATE_PROFILES_ALL_OPTION_ID);
    const hasAll = ids.includes(CRM_CREATE_PROFILES_ALL_OPTION_ID);
    const nonAllOptionIds = dropdownOptions
      .filter((option) => option.id !== CRM_CREATE_PROFILES_ALL_OPTION_ID)
      .map((option) => option.id);

    if (!hadAll && hasAll) {
      setSelectedExternalIds(
        nonAllOptionIds
          .map((id) => optionIdToExternalId.get(id))
          .filter((value): value is string => !!value),
      );
      return;
    }

    if (hadAll && !hasAll) {
      setSelectedExternalIds([]);
      return;
    }

    const selectedNonAll = ids.filter((id) => id !== CRM_CREATE_PROFILES_ALL_OPTION_ID);
    setSelectedExternalIds(
      selectedNonAll
        .map((id) => optionIdToExternalId.get(id))
        .filter((value): value is string => !!value),
    );
  };

  const handleCreate = async () => {
    if (selectedExternalIds.length === 0) {
      toast.error("Select at least one GMS profile");
      return;
    }

    const selectedMap = new Map(options.map((o) => [String(o.id), o]));
    setSaving(true);
    setStep("processing");
    setProcessed(0);
    setCreatedCount(0);
    setFailedCount(0);
    setFailedItems([]);

    for (const externalId of selectedExternalIds) {
      const option = selectedMap.get(externalId);
      const fallbackLabel = option?.label || `GMS profile #${externalId}`;

      try {
        // Old CRM flow uses provider slug in URL (e.g. /crm/abc-fitness/...).
        // Try slug first, then fall back to numeric ID to support both APIs.
        const externalResponse = await fetchExternalById(
          accountId,
          crmIdentifier,
          "profiles",
          externalId,
        ).catch(() => fetchExternalById(accountId, crm.id, "profiles", externalId));
        const single = externalResponse?.single ?? {};
        const firstName = String(single.first_name ?? option?.first_name ?? "").trim();
        const lastName = String(single.last_name ?? option?.last_name ?? "").trim();
        const payload: Record<string, unknown> = {
          first_name: firstName || "GMS",
          last_name: lastName || "Profile",
          birthday: normalizeCrmProfileBirthday(single.birthday_at),
          gender: normalizeCrmProfileGender(single.gender),
          client_access: "0",
          groups: [],
          staffs: [],
          notepad_text: "",
          measurement_system: "imperial",
          parq: [],
        };

        const email = String(single.email ?? "").trim();
        if (email) payload.email = email;

        const created = await createProfileWithDisabledValidation(payload);
        const profileId = extractCreatedProfileIdFromCrmApi(created);
        if (!profileId) throw new Error("Created profile ID missing");

        await addCrmMapping(accountId, crmIdentifier, "profiles", {
          internal_id: profileId,
          external_id: String(externalId),
        }).catch(() =>
          addCrmMapping(accountId, crm.id, "profiles", {
            internal_id: profileId,
            external_id: String(externalId),
          }),
        );

        setCreatedCount((prev) => prev + 1);
      } catch {
        setFailedCount((prev) => prev + 1);
        setFailedItems((prev) => [...prev, fallbackLabel]);
      } finally {
        setProcessed((prev) => prev + 1);
      }
    }

    setSaving(false);
    onSuccess();
  };

  const handleClose = (next: boolean) => {
    if (saving) return;
    onOpenChange(next);
  };

  return (
    <ResponsiveModal open={open} onOpenChange={handleClose}>
      <ResponsiveModalContent className="sm:max-w-xl">
        <ResponsiveModalHeader className="px-4 pb-4 pt-4 md:px-0">
          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <UserRoundPlus className="h-5 w-5" />
            </div>
            <div>
              <ResponsiveModalTitle>Create Profiles from GMS</ResponsiveModalTitle>
              <ResponsiveModalDescription>
                Select GMS profiles to create them in TrainerMetrics and auto-map them.
              </ResponsiveModalDescription>
            </div>
          </div>
        </ResponsiveModalHeader>

        {step === "select" ? (
          <div className="space-y-4 px-4 md:px-0">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : (
              <MultiSelectDropdown
                label="GMS Profiles"
                placeholder="Select GMS profiles..."
                options={dropdownOptions}
                selected={selectedOptionIds}
                onChange={handleSelectionChange}
                maxVisibleSelected={5}
              />
            )}

            <div className="text-xs text-slate-500">{selectedCount} selected</div>
          </div>
        ) : (
          <div className="space-y-4 px-4 md:px-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-700">
                {processed} of {selectedExternalIds.length}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width:
                      selectedExternalIds.length > 0
                        ? `${(processed / selectedExternalIds.length) * 100}%`
                        : "0%",
                  }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span>Created: {createdCount}</span>
                <span>Failed: {failedCount}</span>
              </div>
            </div>

            {failedItems.length > 0 && (
              <div className="max-h-32 overflow-y-auto rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-rose-700">
                  Failed items
                </p>
                {failedItems.map((item, idx) => (
                  <p key={`${item}-${idx}`} className="text-xs text-rose-700">
                    {item}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:flex-none md:px-4"
          >
            {step === "processing" && !saving ? "Close" : "Cancel"}
          </button>
          {step === "select" && (
            <button
              type="button"
              onClick={handleCreate}
              disabled={saving || selectedExternalIds.length === 0}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {saving ? "Creating..." : "Create"}
            </button>
          )}
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
