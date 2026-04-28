"use client";

import { Loader2 } from "lucide-react";
import { useMetricProtocol } from "@/hooks/use-metrics";
import type { ProtocolModalProps } from "@/types/metrics";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";

export function ProtocolModal({
  open,
  onOpenChange,
  metric,
  label,
}: ProtocolModalProps) {
  const { data, isLoading } = useMetricProtocol(metric, open);

  const renderValue = (val: unknown) => {
    if (val == null) return null;
    if (typeof val === "string") return <p className="text-sm text-slate-700">{val}</p>;
    if (typeof val === "number") return <p className="text-sm text-slate-700">{val}</p>;
    if (Array.isArray(val)) {
      if (val.length === 0) return null;
      return (
        <ul className="list-disc pl-5 space-y-1">
          {val.map((item, i) => (
            <li key={i} className="text-sm text-slate-700">
              {String(item)}
            </li>
          ))}
        </ul>
      );
    }
    if (typeof val === "object") {
      const obj = val as Record<string, unknown>;
      return (
        <div className="space-y-1">
          {obj.text != null && (
            <p className="text-sm text-slate-700">{String(obj.text)}</p>
          )}
          {Array.isArray(obj.content) && obj.content.length > 0 && (
            <ul className="list-disc pl-5 space-y-1">
              {obj.content.map((item, i) => (
                <li key={i} className="text-sm text-slate-700">
                  {String(item)}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Protocol — {label}</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Testing protocol and instructions.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="max-h-[60vh] overflow-y-auto px-4 md:px-0">
          {isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : !data ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No protocol available for this metric.
            </p>
          ) : (
            <div className="space-y-5">
              {data.title && (
                <h3 className="text-base font-bold text-slate-900">{data.title}</h3>
              )}
              {data.purpose && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Purpose
                  </p>
                  {renderValue(data.purpose)}
                </div>
              )}
              {data.equipment && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Equipment
                  </p>
                  {renderValue(data.equipment)}
                </div>
              )}
              {data.procedure && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Procedure
                  </p>
                  {renderValue(data.procedure)}
                </div>
              )}
              {data.notes && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Notes
                  </p>
                  {renderValue(data.notes)}
                </div>
              )}
              {/* Render any extra keys */}
              {Object.entries(data)
                .filter(
                  ([k]) =>
                    ![
                      "title",
                      "purpose",
                      "equipment",
                      "procedure",
                      "notes",
                      "sections",
                      "metric_id",
                    ].includes(k),
                )
                .map(([k, v]) => (
                  <div key={k} className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {k.replace(/_/g, " ")}
                    </p>
                    {renderValue(v)}
                  </div>
                ))}
            </div>
          )}
        </div>

        <ResponsiveModalFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:w-auto md:px-6"
          >
            Close
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
