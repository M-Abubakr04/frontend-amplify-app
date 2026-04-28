"use client";

import { useState, useEffect, useCallback } from "react";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";
import { useAddMapping } from "@/hooks/use-crm";
import {
  loadCrmMappingDropdownOptions,
  loadTmMappingDropdownOptions,
} from "@/helpers/crm-mapping-loaders";
import type {
  AddMappingModalProps,
  CrmExternalMappingDropdownOption,
} from "@/types/crm";
import { MappingSearchableDropdown } from "@/components/crm/mapping-searchable-dropdown";

export function AddMappingModal({
  open,
  onOpenChange,
  crm,
  accountId,
  module,
  moduleLabel,
  onSuccess,
}: AddMappingModalProps) {
  const addMutation = useAddMapping();
  const [crmOptions, setCrmOptions] = useState<CrmExternalMappingDropdownOption[]>([]);
  const [tmOptions, setTmOptions] = useState<CrmExternalMappingDropdownOption[]>([]);
  const [crmSearch, setCrmSearch] = useState("");
  const [tmSearch, setTmSearch] = useState("");
  const [selectedCrm, setSelectedCrm] = useState("");
  const [selectedTm, setSelectedTm] = useState("");
  const [loadingCrm, setLoadingCrm] = useState(false);
  const [loadingTm, setLoadingTm] = useState(false);

  const loadCrm = useCallback(
    async (search: string) => {
      setLoadingCrm(true);
      try {
        const opts = await loadCrmMappingDropdownOptions(
          accountId,
          crm.id,
          module,
          search,
        );
        setCrmOptions(opts);
      } catch {
        toast.error("Failed to load GMS items");
      } finally {
        setLoadingCrm(false);
      }
    },
    [accountId, crm.id, module],
  );

  const loadTm = useCallback(
    async (search: string) => {
      setLoadingTm(true);
      try {
        const opts = await loadTmMappingDropdownOptions(module, search, accountId);
        setTmOptions(opts);
      } catch {
        toast.error("Failed to load TrainerMetrics items");
      } finally {
        setLoadingTm(false);
      }
    },
    [module, accountId],
  );

  useEffect(() => {
    if (open) {
      loadCrm("");
      loadTm("");
      setSelectedCrm("");
      setSelectedTm("");
      setCrmSearch("");
      setTmSearch("");
    }
  }, [open, loadCrm, loadTm]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => loadCrm(crmSearch), 300);
    return () => clearTimeout(t);
  }, [crmSearch, open, loadCrm]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => loadTm(tmSearch), 300);
    return () => clearTimeout(t);
  }, [tmSearch, open, loadTm]);

  const handleSave = async () => {
    if (!selectedCrm) {
      toast.error(`GMS ${moduleLabel} is required`);
      return;
    }
    if (!selectedTm) {
      toast.error(`TrainerMetrics ${moduleLabel} is required`);
      return;
    }

    await addMutation.mutateAsync({
      accountId,
      crmId: crm.id,
      module,
      data: {
        internal_id: Number(selectedTm),
        external_id: String(selectedCrm),
      },
    });
    onOpenChange(false);
    onSuccess();
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="sm:max-w-lg">
        <ResponsiveModalHeader className="px-4 pb-4 pt-4 md:px-0">
          <div className="flex items-center gap-3 justify-center md:justify-start">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <ResponsiveModalTitle>New {moduleLabel} Mapping</ResponsiveModalTitle>
              <ResponsiveModalDescription>
                Map a GMS {moduleLabel.toLowerCase()} to a TrainerMetrics{" "}
                {moduleLabel.toLowerCase()}.
              </ResponsiveModalDescription>
            </div>
          </div>
        </ResponsiveModalHeader>

        <div className="space-y-5 px-4 md:px-0">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">
              GMS {moduleLabel}
            </label>
            <MappingSearchableDropdown
              options={crmOptions}
              value={selectedCrm}
              onChange={setSelectedCrm}
              placeholder={`Select GMS ${moduleLabel}…`}
              loading={loadingCrm}
              searchValue={crmSearch}
              onSearchChange={setCrmSearch}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">
              TrainerMetrics {moduleLabel}
            </label>
            <MappingSearchableDropdown
              options={tmOptions}
              value={selectedTm}
              onChange={setSelectedTm}
              placeholder={`Select TrainerMetrics ${moduleLabel}…`}
              loading={loadingTm}
              searchValue={tmSearch}
              onSearchChange={setTmSearch}
            />
          </div>
        </div>

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!selectedCrm || !selectedTm || addMutation.isPending}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {addMutation.isPending ? "Saving…" : "Save"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
