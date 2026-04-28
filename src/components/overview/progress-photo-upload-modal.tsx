"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Loader2, UploadCloud, X } from "lucide-react";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useProfileGalleryUpload } from "@/hooks/use-files";
import type { ProgressPhotoUploadModalProps } from "@/types/profiles";

export type { ProgressPhotoUploadModalProps } from "@/types/profiles";

export function ProgressPhotoUploadModal({
  profileId,
  open,
  onOpenChange,
}: ProgressPhotoUploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [testDate, setTestDate] = useState(() => new Date().toISOString().slice(0, 10));
  const uploadMutation = useProfileGalleryUpload(profileId);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setSelectedFile(acceptedFiles[0]!);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    onDrop,
    multiple: false,
    disabled: uploadMutation.isPending,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (uploadMutation.isPending) return;
    if (!nextOpen) {
      setSelectedFile(null);
      setTestDate(new Date().toISOString().slice(0, 10));
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = () => {
    if (!selectedFile) return;
    uploadMutation.mutate(
      { file: selectedFile, testDate, isProgress: true },
      {
        onSuccess: () => {
          setSelectedFile(null);
          setTestDate(new Date().toISOString().slice(0, 10));
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent className="md:max-w-sm">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Upload Progress Photo</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Choose a photo and set the date for comparison tracking.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>
        <div className="space-y-4 px-4 pb-4 md:px-0">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Photo
            </label>
            <div
              {...getRootProps()}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 transition-colors ${
                uploadMutation.isPending
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                  : isDragActive
                    ? "cursor-pointer border-blue-500 bg-blue-50"
                    : "cursor-pointer border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/80"
              }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="h-10 w-10 text-slate-400" />
              <p className="text-center text-sm font-medium text-slate-600">
                {isDragActive
                  ? "Drop photo here"
                  : selectedFile
                    ? selectedFile.name
                    : "Drop a photo here or click to browse"}
              </p>
              <p className="text-xs text-slate-400">Images only</p>
            </div>
            {selectedFile && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="min-w-0 truncate text-sm text-slate-700">
                  {selectedFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  disabled={uploadMutation.isPending}
                  className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:pointer-events-none disabled:opacity-50"
                  title="Remove"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Date
            </label>
            <input
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            disabled={uploadMutation.isPending}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedFile || uploadMutation.isPending}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {uploadMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                Uploading…
              </>
            ) : (
              "Upload"
            )}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
