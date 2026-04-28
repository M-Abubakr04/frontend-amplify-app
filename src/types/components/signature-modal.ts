import type { CSSProperties } from "react";

export interface SignatureFontOption {
  name: string;
  style: CSSProperties;
}

export const SIGNATURE_FONT_OPTIONS: SignatureFontOption[] = [
  {
    name: "Great Vibes",
    style: { fontFamily: "Great Vibes, cursive", fontSize: "32px" },
  },
  { name: "Courgette", style: { fontFamily: "Courgette, cursive", fontSize: "32px" } },
  {
    name: "Sacramento",
    style: { fontFamily: "Sacramento, cursive", fontSize: "36px" },
  },
  { name: "Cookie", style: { fontFamily: "Cookie, cursive", fontSize: "36px" } },
];

export interface SignatureModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (dataUrl: string) => void;
  profileName?: string;
}
