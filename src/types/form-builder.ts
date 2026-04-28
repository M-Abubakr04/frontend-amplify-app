import type { LucideIcon } from "lucide-react";
import { AlignLeft, Heading2, MessageCircleQuestion, PenLine } from "lucide-react";

import type { InputStatus, InputType } from "@/types/form";

export interface FormBuilderProps {
  inputStatus: InputStatus[] | null;
  setInputStatus: (inputs: InputStatus[]) => void;
}

export interface FormBuilderPaletteItem {
  type: InputType;
  label: string;
  Icon: LucideIcon;
  color: string;
  bg: string;
}

export const FORM_BUILDER_PALETTE_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: "section",
    label: "Section",
    Icon: Heading2,
    color: "#334155",
    bg: "#f1f5f9",
  },
  {
    type: "question",
    label: "Question",
    Icon: MessageCircleQuestion,
    color: "#3B82F6",
    bg: "#eff6ff",
  },
  {
    type: "paragraph",
    label: "Paragraph",
    Icon: AlignLeft,
    color: "#38B2AC",
    bg: "#ecfeff",
  },
  {
    type: "signature",
    label: "Signature",
    Icon: PenLine,
    color: "#FB923C",
    bg: "#fff7ed",
  },
];

export const FORM_BUILDER_FIELD_INPUT_CLASS =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20";

export const FORM_BUILDER_FIELD_SELECT_CLASS =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 cursor-pointer";

export const FORM_BUILDER_INPUT_TYPE_OPTIONS = [
  { id: 1, title: "Yes/No", type: "survey" as const },
  { id: 2, title: "Short Answer", type: "short" as const },
  { id: 3, title: "Text Area", type: "textarea" as const },
  { id: 4, title: "Number", type: "number" as const },
  { id: 5, title: "Multiple Choice (Single Selection)", type: "radio" as const },
  { id: 6, title: "Checkbox (Multiple Selection)", type: "checkbox" as const },
];
