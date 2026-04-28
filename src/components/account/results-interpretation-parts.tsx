"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCOUNT_INTERPRETATION_TEXT_MAX,
  ACCOUNT_INTERPRETATION_TEXT_MIN,
  type AccountInterpretation,
} from "@/types/account";

export function InterpretationTextarea({
  item,
  onSave,
}: {
  item: AccountInterpretation;
  onSave: (id: number, value: string) => Promise<void>;
}) {
  const [prevInterpretation, setPrevInterpretation] = useState(item.interpretation);
  const [text, setText] = useState(item.interpretation ?? "");
  const [touched, setTouched] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  if (prevInterpretation !== item.interpretation) {
    setPrevInterpretation(item.interpretation);
    setText(item.interpretation ?? "");
  }

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(() => {
    resize();
  }, [text]);

  const error =
    touched && text.length > 0 && text.length < ACCOUNT_INTERPRETATION_TEXT_MIN
      ? `At least ${ACCOUNT_INTERPRETATION_TEXT_MIN} characters`
      : "";

  const handleBlur = async () => {
    setTouched(true);
    if (text.length > 0 && text.length < ACCOUNT_INTERPRETATION_TEXT_MIN) return;
    if (text === (item.interpretation ?? "")) return;
    await onSave(item.id, text);
  };

  return (
    <div>
      <textarea
        ref={textareaRef}
        value={text}
        maxLength={ACCOUNT_INTERPRETATION_TEXT_MAX}
        rows={1}
        onChange={(e) => {
          setText(e.target.value);
          setTouched(true);
        }}
        onBlur={handleBlur}
        placeholder="Enter interpretation…"
        className={`w-full resize-none overflow-hidden rounded-xl border px-3 py-2.5 text-sm leading-relaxed outline-none transition focus:ring-2 focus:ring-blue-500/20 ${
          error
            ? "border-red-300 focus:border-red-400"
            : "border-slate-200 focus:border-blue-400"
        } bg-white text-slate-700 placeholder:text-slate-400`}
      />
      <div className="mt-1 flex items-center justify-between">
        <span>{error && <p className="text-xs text-red-500">{error}</p>}</span>
        <span
          className={`text-xs ${text.length >= ACCOUNT_INTERPRETATION_TEXT_MAX ? "text-red-500" : "text-slate-400"}`}
        >
          {text.length} / {ACCOUNT_INTERPRETATION_TEXT_MAX}
        </span>
      </div>
    </div>
  );
}

export function InterpretationCard({
  item,
  onSave,
}: {
  item: AccountInterpretation;
  onSave: (id: number, value: string) => Promise<void>;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {item.category}
      </p>
      <h3 className="mt-0.5 mb-3 font-bold text-slate-900">{item.metric}</h3>
      <InterpretationTextarea item={item} onSave={onSave} />
    </div>
  );
}
