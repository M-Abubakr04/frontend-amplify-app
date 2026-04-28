"use client";

import { useCallback, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";

import { useAccount } from "@/hooks/use-account";
import { useUpdateAccount, uploadFile } from "@/hooks/use-account-settings";
import { ProfileImage } from "@/components/profile-image";

export function BrandingTab() {
  const { data: accountData } = useAccount();
  const account = accountData?.data;
  const updateMutation = useUpdateAccount();

  const rawLogo = account?.file_logo;
  const existingLogoPath =
    rawLogo && typeof rawLogo === "object" && "path" in rawLogo
      ? ((rawLogo as { path?: string }).path ?? null)
      : typeof rawLogo === "string"
        ? rawLogo
        : null;

  const [primaryColor, setPrimaryColor] = useState(account?.primary_color ?? "#3b82f6");
  const colorDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [logoPath, setLogoPath] = useState<string | null>(existingLogoPath);
  const [uploading, setUploading] = useState(false);

  const handleColorChange = (hex: string) => {
    setPrimaryColor(hex);
    if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
    colorDebounceRef.current = setTimeout(async () => {
      try {
        await updateMutation.mutateAsync({ primary_color: hex });
        toast.success("Primary color updated");
      } catch {
        // Error toast from hook
      }
    }, 600);
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      setUploading(true);
      try {
        const uploaded = await uploadFile(file);
        const res = await updateMutation.mutateAsync({ file_id: uploaded.id });
        const logoData = (res as { data?: { file_logo?: { path?: string } } })?.data
          ?.file_logo;
        const newPath = logoData?.path ?? uploaded.path;
        setLogoPath(newPath);
        toast.success("Logo updated");
      } catch {
        toast.error("Failed to upload logo");
      } finally {
        setUploading(false);
      }
    },
    [updateMutation],
  );

  const handleRemoveLogo = async () => {
    try {
      await updateMutation.mutateAsync({ file_id: null });
      setLogoPath(null);
      toast.success("Logo removed");
    } catch {
      // Error toast from hook
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"] },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <div className="space-y-8">
      {/* Primary Color */}
      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Primary Color</h3>
        <p className="mb-4 text-xs text-slate-500">
          Sets the main accent color for the account.
        </p>
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => handleColorChange(e.target.value)}
              className="h-10 w-16 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
              title="Pick a color"
            />
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <div
              className="h-5 w-5 shrink-0 rounded-full border border-white shadow-sm ring-1 ring-slate-200"
              style={{ backgroundColor: primaryColor }}
            />
            <input
              type="text"
              value={primaryColor.toUpperCase()}
              onChange={(e) => {
                const val = e.target.value.startsWith("#")
                  ? e.target.value
                  : `#${e.target.value}`;
                if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                  handleColorChange(val);
                }
              }}
              maxLength={7}
              className="font-mono text-sm text-slate-700 bg-transparent outline-none w-20"
              spellCheck={false}
            />
          </div>
          {updateMutation.isPending && (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          )}
        </div>
      </div>

      {/* Logo Upload */}
      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Account Logo</h3>
        <p className="mb-4 text-xs text-slate-500">
          Upload a logo for your account (PNG, JPG, SVG recommended).
        </p>

        {logoPath ? (
          <div className="relative inline-block">
            <div className="flex h-24 w-48 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ProfileImage
                src={logoPath}
                alt="Account logo"
                fill
                className="object-contain p-3"
                fallback={<span className="text-xs text-slate-400">Logo</span>}
              />
            </div>
            <button
              type="button"
              onClick={handleRemoveLogo}
              disabled={updateMutation.isPending}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow transition hover:bg-red-600 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition ${
              isDragActive
                ? "border-blue-400 bg-blue-50"
                : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100"
            } ${uploading ? "pointer-events-none opacity-60" : ""}`}
          >
            <input {...getInputProps()} />
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            ) : (
              <>
                <Upload className="h-6 w-6 text-slate-400" />
                <p className="text-center text-sm text-slate-500">
                  {isDragActive ? "Drop to upload" : "Drag & drop or click to upload"}
                </p>
                <p className="text-xs text-slate-400">PNG, JPG, SVG, GIF, WebP</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
