"use client";

import type { ParQQuestionRowProps } from "@/types/create-profile-form";

export function ParQQuestionRow({
  item,
  index,
  value,
  onChange,
  signature,
  onSetSignature,
  onClearSignature,
}: ParQQuestionRowProps) {
  const type = (item.type ?? "radio") as string;
  const text = (item.question ??
    item.title ??
    (item as { text?: string }).text ??
    "") as string;

  if (type === "textarea") {
    return (
      <div className="space-y-1">
        <label className="text-sm font-medium text-slate-700">
          {index + 1}. {text}
        </label>
        <textarea
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }
  if (type === "signature") {
    const sigUrl = signature?.thumbnail_path ?? signature?.path ?? null;
    return (
      <div className="space-y-1">
        <label className="text-sm font-medium text-slate-700">
          {index + 1}. {text}
        </label>
        <div className="mt-1">
          {sigUrl ? (
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- signature data/blob URL */}
              <img
                src={sigUrl}
                alt="Signature"
                className="h-16 border border-slate-200 rounded-lg object-contain bg-white"
              />
              <button
                type="button"
                onClick={onClearSignature}
                className="text-sm text-red-600 hover:underline"
              >
                Clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSetSignature}
              className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Add E-Signature
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate-700">
        {index + 1}. {text}
      </label>
      <div className="flex flex-col gap-2 pt-1">
        {["Yes", "No"].map((opt) => (
          <label key={opt} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name={`parq-${item.id}`}
              checked={(value === 1 && opt === "Yes") || (value === 0 && opt === "No")}
              onChange={() => onChange(opt === "Yes" ? 1 : 0)}
              className="rounded-full border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-slate-700">{opt}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
