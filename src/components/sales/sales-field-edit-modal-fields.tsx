"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { SalesFieldEditModalProps } from "@/types/sales";
import { ResponsiveModalFooter } from "@/components/ui/responsive-modal";

type ModalFieldsProps = Pick<
  SalesFieldEditModalProps,
  "initialValue" | "placeholder" | "fieldType" | "isSaving" | "minValue" | "onSave"
> & {
  onCancel: () => void;
};

export function SalesFieldEditModalFields({
  initialValue,
  placeholder,
  fieldType,
  isSaving,
  minValue,
  onCancel,
  onSave,
}: ModalFieldsProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <>
      <div className="space-y-4 px-4 md:px-0">
        {fieldType === "textarea" ? (
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={5}
            className="w-full resize-y rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        ) : (
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            min={minValue}
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        )}
      </div>
      <ResponsiveModalFooter className="flex-row gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => onSave(value)}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
        >
          {isSaving ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Saving…
            </span>
          ) : (
            "Save"
          )}
        </button>
      </ResponsiveModalFooter>
    </>
  );
}
