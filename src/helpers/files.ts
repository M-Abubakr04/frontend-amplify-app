import type { GalleryItem } from "@/types/files";
import { Image, Video, File as FileIcon } from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

/** react-dropzone accept map by tab */
export const ACCEPT_BY_TAB: Record<
  "images" | "videos" | "documents",
  { [key: string]: readonly string[] }
> = {
  images: { "image/*": [] },
  videos: { "video/*": [] },
  documents: {
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
      ".docx",
    ],
    "application/vnd.ms-excel": [".xls"],
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    "text/plain": [".txt"],
    "application/zip": [".zip"],
  },
};

export const MEDIA_TABS: {
  id: "images" | "videos" | "documents";
  label: string;
  icon: typeof Image;
}[] = [
  { id: "images", label: "Photos", icon: Image },
  { id: "videos", label: "Videos", icon: Video },
  { id: "documents", label: "Docs", icon: FileIcon },
];

/** Known file extensions so we don't treat IDs (e.g. .100242) as the extension. */
export const KNOWN_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "txt",
  "zip",
  "csv",
  "rtf",
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "heic",
  "mp4",
  "mov",
  "avi",
  "webm",
  "mkv",
]);

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function fileName(f: GalleryItem): string {
  return f.name ?? f.file_name ?? "—";
}

export function fileTypeLabel(f: GalleryItem): string {
  return f.format ?? f.media_type ?? "—";
}

/** Build a download filename with correct extension. */
export function getDownloadFileName(f: GalleryItem): string {
  let base = (fileName(f) || "download").trim();
  if (base === "—" || !base) base = "download";
  const ext = (f.extension ?? f.format ?? "").trim().toLowerCase().replace(/^\./, "");
  const lastDot = base.lastIndexOf(".");
  if (lastDot > 0) {
    const suffix = base.slice(lastDot + 1).toLowerCase();
    if (!KNOWN_EXTENSIONS.has(suffix) && /^\d+$/.test(suffix)) {
      base = base.slice(0, lastDot);
    } else if (KNOWN_EXTENSIONS.has(suffix) && !ext) {
      return base;
    }
  }
  if (!ext) return base;
  if (base.toLowerCase().endsWith(`.${ext}`)) return base;
  return `${base}.${ext}`;
}

/** Convert a data URL (e.g. canvas / signature) to a `File` for upload. */
export function dataUrlToFile(dataUrl: string, filename = "signature.png"): File {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] ?? "image/png";
  const bstr = atob(arr[1] ?? "");
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while (n--) u8[n] = bstr.charCodeAt(n);
  return new File([u8], filename, { type: mime });
}
