"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { SingleSelectDropdown } from "@/components/ui/single-select-dropdown";
import { fetchExternals, fetchExternalById } from "@/hooks/use-crm";
import { crmPickerRowLabel, isNonEmptyRecordObject } from "@/helpers/crm";
import { isMotionsoftStyleCrm } from "@/helpers/crm-create-from-list";
import type { CreateFromCrmPickerModalProps, ExternalItem } from "@/types/crm";

export type { CreateFromCrmPickerModalProps } from "@/types/crm";

export function CreateFromCrmPickerModal({
  open,
  onOpenChange,
  crm,
  accountId,
  module,
  title,
  subtitle,
  searchPlaceholder,
  onContinue,
}: CreateFromCrmPickerModalProps) {
  const crmIdentifier = crm.name || crm.id;
  const motionsoft = useMemo(() => isMotionsoftStyleCrm(crm), [crm]);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [rows, setRows] = useState<ExternalItem[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [single, setSingle] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadList = useCallback(
    async (search: string) => {
      if (motionsoft && !search) {
        setRows([]);
        return;
      }
      setListLoading(true);
      try {
        const data = await fetchExternals(accountId, crm.id, module, {
          page: 1,
          limit: 500,
          search: search || undefined,
        });
        const list = (data.list ?? []).filter((row) => row.is_mapped === false);
        const sorted = [...list].sort((a, b) =>
          crmPickerRowLabel(module, a).localeCompare(
            crmPickerRowLabel(module, b),
            undefined,
            {
              sensitivity: "base",
            },
          ),
        );
        setRows(sorted);
      } catch {
        toast.error("Failed to load GMS list");
        setRows([]);
      } finally {
        setListLoading(false);
      }
    },
    [accountId, crm.id, module, motionsoft],
  );

  useEffect(() => {
    if (!open) return;
    if (motionsoft && !debouncedSearch) {
      setRows([]);
      return;
    }
    void loadList(debouncedSearch);
  }, [open, debouncedSearch, motionsoft, loadList]);

  useEffect(() => {
    if (!open) return;
    setSearchInput("");
    setDebouncedSearch("");
    setRows([]);
    setSelectedId(null);
    setSingle(null);
  }, [open]);

  useEffect(() => {
    if (!open || !selectedId) {
      setSingle(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setDetailLoading(true);
      setSingle(null);
      try {
        const res = await fetchExternalById(
          accountId,
          crmIdentifier,
          module,
          selectedId,
        ).catch(() => fetchExternalById(accountId, crm.id, module, selectedId));
        if (cancelled) return;
        const s = res?.single;
        if (s && typeof s === "object" && !Array.isArray(s)) {
          setSingle(s as Record<string, unknown>);
        } else {
          setSingle(null);
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load GMS record details");
          setSingle(null);
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, selectedId, accountId, crm.id, crmIdentifier, module]);

  const canContinue = !!selectedId && isNonEmptyRecordObject(single) && !detailLoading;

  const handleContinue = () => {
    if (!selectedId || !isNonEmptyRecordObject(single)) return;
    onContinue({
      accountId,
      crmId: typeof crm.id === "number" ? crm.id : Number(crm.id) || 0,
      crmIdentifier,
      externalId: selectedId,
      single: single!,
    });
    onOpenChange(false);
  };

  const selectOptions = useMemo(
    () =>
      rows.map((row) => ({
        id: String(row.id),
        title: crmPickerRowLabel(module, row),
      })),
    [rows, module],
  );

  const emptyMessage =
    motionsoft && !debouncedSearch
      ? "Enter a search to load GMS records."
      : "No unmapped GMS records found.";

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="sm:max-w-lg">
        <ResponsiveModalHeader className="px-4 pb-2 pt-4 md:px-0">
          <ResponsiveModalTitle>{title}</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Choose one unmapped GMS record. After you save in TrainerMetrics, the GMS
            mapping is added automatically.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="space-y-4 px-4 md:px-0">
          <SingleSelectDropdown
            label={subtitle}
            placeholder="Select a GMS record…"
            options={selectOptions}
            value={selectedId}
            onChange={setSelectedId}
            serverSearch
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            searchPlaceholder={searchPlaceholder}
            loading={listLoading}
            emptyMessage={emptyMessage}
          />
          {motionsoft && !searchInput.trim() ? (
            <p className="text-xs text-slate-500">
              Motionsoft: type to search before the GMS list loads.
            </p>
          ) : null}
          {selectedId && detailLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
              Loading record details…
            </div>
          ) : null}
        </div>

        <ResponsiveModalFooter className="flex-row gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!canContinue}
            onClick={handleContinue}
            className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            Continue
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
