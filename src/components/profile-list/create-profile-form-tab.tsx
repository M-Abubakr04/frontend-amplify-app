"use client";

import type { CreateProfileFormTabProps } from "@/types/create-profile-form";

export function CreateProfileFormTab({
  formData,
  answers,
  signature,
  setAnswers,
  setSignature,
  onOpenSignatureModal,
}: CreateProfileFormTabProps) {
  const updateAnswer = (inputId: number, value: string | number | null) => {
    const existing = answers.findIndex((a) => a.input_id === inputId);
    if (existing >= 0) {
      const updated = [...answers];
      updated[existing] = { input_id: inputId, value };
      setAnswers(updated);
    } else {
      setAnswers([...answers, { input_id: inputId, value }]);
    }
  };

  const getValue = (inputId: number) => {
    return answers.find((a) => a.input_id === inputId)?.value ?? null;
  };

  const sortedInputs = [...(formData.inputs ?? [])].sort(
    (a, b) => (a.sort ?? 0) - (b.sort ?? 0),
  );

  return (
    <div className="mx-auto  space-y-6">
      <h3 className="text-lg font-semibold text-slate-900">{formData.name}</h3>
      {formData.description && (
        <p className="text-sm text-slate-600">{formData.description}</p>
      )}
      <div className="space-y-6">
        {sortedInputs.map((input) => {
          const value = getValue(input.id);
          if (input.type === "section") {
            return (
              <div key={input.id} className="pt-4">
                <h4 className="text-base font-semibold text-slate-900">
                  {input.label}
                </h4>
              </div>
            );
          }
          if (input.type === "textarea") {
            return (
              <div key={input.id} className="space-y-1">
                <label className="text-sm font-medium text-slate-700">
                  {input.label}
                  {input.required && <span className="text-red-500"> *</span>}
                </label>
                <textarea
                  value={value ?? ""}
                  onChange={(e) => updateAnswer(input.id, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  rows={3}
                  placeholder={input.placeholder}
                />
              </div>
            );
          }
          if (input.type === "number") {
            const from = input.from ?? -Infinity;
            const to = input.to ?? Infinity;
            return (
              <div key={input.id} className="space-y-1">
                <label className="text-sm font-medium text-slate-700">
                  {input.label}
                  {input.required && <span className="text-red-500"> *</span>}
                </label>
                <input
                  type="number"
                  min={from}
                  max={to}
                  value={value ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value ? Number(e.target.value) : null;
                    if (raw === null) {
                      updateAnswer(input.id, null);
                      return;
                    }
                    const clamped = Math.min(to, Math.max(from, raw));
                    updateAnswer(input.id, clamped);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder={input.placeholder}
                />
              </div>
            );
          }
          if (input.type === "survey") {
            return (
              <div key={input.id} className="space-y-1">
                <label className="text-sm font-medium text-slate-700">
                  {input.label}
                  {input.required && <span className="text-red-500"> *</span>}
                </label>
                <div className="space-y-2">
                  {["Yes", "No"].map((opt) => (
                    <label key={opt} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name={`input-${input.id}`}
                        checked={
                          (value === 1 && opt === "Yes") ||
                          (value === 0 && opt === "No")
                        }
                        onChange={() => updateAnswer(input.id, opt === "Yes" ? 1 : 0)}
                        className="border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          }
          if (input.type === "signature") {
            return (
              <div key={input.id} className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">
                  {input.label || "Signature"}
                  {input.required && <span className="text-red-500"> *</span>}
                </label>
                <div className="mt-1">
                  {signature ? (
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- signature data URL */}
                      <img
                        src={
                          signature.startsWith("data:")
                            ? signature
                            : `data:image/png;base64,${signature}`
                        }
                        alt="Signature"
                        className="h-16 border border-slate-200 rounded-lg object-contain bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSignature(null);
                          updateAnswer(input.id, null);
                        }}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenSignatureModal}
                      className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Add Signature
                    </button>
                  )}
                </div>
              </div>
            );
          }
          return (
            <div key={input.id} className="space-y-1">
              <label className="text-sm font-medium text-slate-700">
                {input.label}
                {input.required && <span className="text-red-500"> *</span>}
              </label>
              <input
                type="text"
                value={value ?? ""}
                onChange={(e) => updateAnswer(input.id, e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                placeholder={input.placeholder}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
