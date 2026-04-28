"use client";

import { useMemo, useState } from "react";
import { Loader2, AlertCircle, Table2, Save, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFieldMappings, useUpdateFieldMappings } from "@/hooks/use-crm";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { CrmFieldsTabProps, FieldMapping } from "@/types/crm";

export function FieldsTab({ crm, accountId, module, moduleLabel }: CrmFieldsTabProps) {
  const { data, isLoading, isError, refetch } = useFieldMappings(
    accountId,
    crm.id,
    module,
  );
  const updateMutation = useUpdateFieldMappings();
  const isMobile = useIsMobile();

  const baseFields = useMemo(
    () =>
      (data?.list ?? []).map((f) => ({
        ...f,
        is_updates_in_enabled: f.is_updates_in_enabled ?? false,
        is_updates_out_enabled: f.is_updates_out_enabled ?? false,
      })),
    [data],
  );

  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [changed, setChanged] = useState(false);

  const fields = useMemo(
    () =>
      baseFields.map((f, i) => ({
        ...f,
        is_updates_in_enabled: overrides[i] ?? f.is_updates_in_enabled,
      })),
    [baseFields, overrides],
  );

  const handleToggle = (index: number) => {
    setOverrides((prev) => ({
      ...prev,
      [index]: !(prev[index] ?? baseFields[index]?.is_updates_in_enabled ?? false),
    }));
    setChanged(true);
  };

  const handleSave = () => {
    if (!changed) return;
    updateMutation.mutate(
      { accountId, crmId: crm.id, module, data: { list: fields } },
      {
        onSuccess: () => {
          setChanged(false);
          setOverrides({});
        },
      },
    );
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">Loading field mappings…</p>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">Unable to load data</p>
          <p className="text-xs text-slate-500">Please check your connection.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ── Empty ──────────────────────────────────────────────────────────────────
  if (fields.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <Table2 className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">No field mappings</p>
          <p className="text-xs text-slate-500">
            No field mappings available for this module.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Header row with Save ── */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            {moduleLabel} Fields
          </h2>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={!changed || updateMutation.isPending}
          className="flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 hover:shadow-blue-300 disabled:opacity-50"
        >
          {updateMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save
        </button>
      </div>

      {/* ── Table / Cards ── */}
      {isMobile ? (
        <div className="grid gap-4">
          {fields.map((field, i) => (
            <div
              key={field.name + i}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="truncate font-bold text-slate-900">{field.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    GMS: {field.crm_field || "—"}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-6 border-t border-slate-100 pt-4">
                <label className="flex cursor-pointer items-center gap-2">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={field.is_updates_in_enabled}
                    onClick={() => handleToggle(i)}
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded border-2 transition-all",
                      field.is_updates_in_enabled
                        ? "border-blue-600 bg-blue-600"
                        : "border-slate-300 bg-white",
                    )}
                  >
                    {field.is_updates_in_enabled && (
                      <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                    )}
                  </button>
                  <span className="text-sm text-slate-700">Updates In</span>
                </label>
                <label className="flex cursor-not-allowed items-center gap-2 opacity-50">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={field.is_updates_out_enabled}
                    disabled
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded border-2 transition-all",
                      field.is_updates_out_enabled
                        ? "border-blue-600 bg-blue-600"
                        : "border-slate-300 bg-white",
                    )}
                  >
                    {field.is_updates_out_enabled && (
                      <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                    )}
                  </button>
                  <span className="text-sm text-slate-700">Updates Out</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 font-semibold text-slate-700">
                  TrainerMetrics {moduleLabel}
                </th>
                <th className="px-6 py-4 font-semibold text-slate-700">
                  GMS {moduleLabel}
                </th>
                <th className="px-6 py-4 text-center font-semibold text-slate-700">
                  Updates In
                </th>
                <th className="px-6 py-4 text-center font-semibold text-slate-700">
                  Updates Out
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fields.map((field, i) => (
                <tr
                  key={field.name + i}
                  className="group transition-colors hover:bg-slate-50/50"
                >
                  <td className="px-6 py-4">
                    <span className="font-semibold text-slate-900">{field.name}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-slate-600">{field.crm_field || "—"}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={field.is_updates_in_enabled}
                        onClick={() => handleToggle(i)}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded border-2 transition-all",
                          field.is_updates_in_enabled
                            ? "border-blue-600 bg-blue-600"
                            : "border-slate-300 bg-white",
                        )}
                      >
                        {field.is_updates_in_enabled && (
                          <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={field.is_updates_out_enabled}
                        disabled
                        className={cn(
                          "flex h-4 w-4 cursor-not-allowed items-center justify-center rounded border-2 opacity-50 transition-all",
                          field.is_updates_out_enabled
                            ? "border-blue-600 bg-blue-600"
                            : "border-slate-300 bg-white",
                        )}
                      >
                        {field.is_updates_out_enabled && (
                          <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
