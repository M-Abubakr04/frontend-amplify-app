"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { NotepadBlockProps } from "@/types/profiles";

export function NotepadBlock({ initialText, onSave, isSaving }: NotepadBlockProps) {
  const [text, setText] = useState(initialText);
  return (
    <>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        placeholder="Add a note…"
        maxLength={1000}
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-slate-500">{text.length}/1000</span>
        <button
          type="button"
          onClick={() => onSave(text)}
          disabled={isSaving}
          className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save
        </button>
      </div>
    </>
  );
}
