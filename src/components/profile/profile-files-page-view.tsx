"use client";

import { useParams } from "next/navigation";
import { useState, useCallback } from "react";
import { apiClient } from "@/lib/api-client";
import {
  Search,
  Plus,
  FileText,
  Trash2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  List as ListIcon,
  LayoutGrid as GridIcon,
  Pencil,
  Eye,
  Download,
  UploadCloud,
  X,
  Loader2,
} from "lucide-react";
import type { GalleryItem } from "@/types/files";
import {
  useProfileGalleryList,
  useProfileGalleryUpload,
  useProfileGalleryUploadMany,
  useProfileGalleryDeleteFile,
  useProfileGalleryUpdate,
} from "@/hooks/use-files";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { ProfileImage } from "@/components/profile-image";
import { useBlobImageUrl } from "@/hooks/use-blob-image-url";
import { useDropzone, type FileRejection } from "react-dropzone";
import { toast } from "sonner";
import { formatDate } from "@/lib/date-utils";
import {
  ACCEPT_BY_TAB,
  MEDIA_TABS,
  fileName,
  fileTypeLabel,
  getDownloadFileName,
} from "@/helpers/files";

export function ProfileIdFilesPageView() {
  const params = useParams();
  const profileId = params?.id as string | undefined;
  const isMobile = useIsMobile();

  const [tab, setTab] = useState<"images" | "videos" | "documents">("images");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("test_date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [editItem, setEditItem] = useState<GalleryItem | null>(null);
  const [viewItem, setViewItem] = useState<GalleryItem | null>(null);
  const [editForm, setEditForm] = useState({
    test_date: "",
    file_name: "",
  });

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadTestDate, setUploadTestDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{
    uploaded: number;
    total: number;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useProfileGalleryList(
    profileId ?? null,
    {
      page,
      perPage,
      search: search.trim(),
      sort,
      dir: sortDir,
      media_type: tab,
    },
  );

  const uploadMutation = useProfileGalleryUpload(profileId ?? null);
  const deleteMutation = useProfileGalleryDeleteFile(profileId ?? null);
  const updateMutation = useProfileGalleryUpdate(profileId ?? null);

  const list = data?.data ?? [];
  const meta = data?.meta;
  const total = meta?.total ?? 0;
  const lastPage = meta?.last_page ?? 1;
  const from = total === 0 ? 0 : (meta?.from ?? (page - 1) * perPage + 1);
  const to = meta?.to ?? Math.min(page * perPage, total);
  const canPrev = page > 1;
  const canNext = page < lastPage;
  const showAsGrid = isMobile || viewMode === "grid";

  const handleSort = (field: string) => {
    if (sort === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSort(field);
      setSortDir("desc");
    }
    setPage(1);
  };

  const openUpload = () => {
    setSelectedFiles([]);
    setUploadFileName("");
    setUploadTestDate(new Date().toISOString().slice(0, 10));
    setUploadModalOpen(true);
  };

  const uploadManyMutation = useProfileGalleryUploadMany(profileId ?? null);

  const onDropzoneDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (acceptedFiles.length) {
        setSelectedFiles((prev) => [...prev, ...acceptedFiles]);
        if (acceptedFiles.length === 1 && !uploadFileName.trim()) {
          setUploadFileName(acceptedFiles[0]!.name);
        }
      }
      if (fileRejections.length) {
        toast.error("Some files were skipped (wrong type for current tab).");
      }
    },
    [uploadFileName],
  );

  const isUploading = uploadMutation.isPending || uploadManyMutation.isPending;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPT_BY_TAB[tab],
    onDrop: onDropzoneDrop,
    multiple: true,
    noClick: false,
    noKeyboard: false,
    disabled: isUploading,
  });

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadSubmit = () => {
    if (selectedFiles.length === 0) return;
    const total = selectedFiles.length;
    if (total === 1) {
      setUploadProgress({ uploaded: 0, total: 1 });
      uploadMutation.mutate(
        {
          file: selectedFiles[0]!,
          fileName: uploadFileName.trim() || undefined,
          testDate: uploadTestDate || undefined,
        },
        {
          onSuccess: () => {
            setUploadProgress({ uploaded: 1, total: 1 });
            setUploadModalOpen(false);
            setSelectedFiles([]);
            setUploadProgress(null);
          },
          onError: () => setUploadProgress(null),
        },
      );
    } else {
      setUploadProgress({ uploaded: 0, total });
      uploadManyMutation.mutate(
        {
          files: selectedFiles,
          testDate: uploadTestDate || undefined,
          onProgress: (uploaded, t) => setUploadProgress({ uploaded, total: t }),
        },
        {
          onSettled: () => setUploadProgress(null),
          onSuccess: () => {
            setUploadModalOpen(false);
            setSelectedFiles([]);
          },
        },
      );
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      setConfirmDelete(null);
    } catch {
      // toast in hook
    }
  };

  const openEdit = (f: GalleryItem) => {
    setEditItem(f);
    setEditForm({
      test_date: f.test_date
        ? f.test_date.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      file_name: fileName(f),
    });
  };

  const handleUpdateSubmit = () => {
    if (!editItem) return;
    updateMutation.mutate(
      {
        id: editItem.id,
        file_data: {
          id: editItem.id,
          name: editForm.file_name.trim() || fileName(editItem) || "file",
        },
        test_date: editForm.test_date || new Date().toISOString().slice(0, 10),
      },
      {
        onSuccess: () => {
          setEditItem(null);
        },
      },
    );
  };

  const isImageItem = (f: GalleryItem) =>
    tab === "images" ||
    (f.media_type ?? f.format ?? "").toLowerCase().includes("image");
  const isVideoItem = (f: GalleryItem) =>
    tab === "videos" ||
    (f.media_type ?? f.format ?? "").toLowerCase().includes("video");
  const isDocItem = (f: GalleryItem) =>
    tab === "documents" || (!isImageItem(f) && !isVideoItem(f));

  const videoViewUrl =
    viewItem && isVideoItem(viewItem) && viewItem.path ? viewItem.path : null;
  const { blobUrl: videoBlobUrl, isLoading: videoLoading } =
    useBlobImageUrl(videoViewUrl);

  const [downloadPending, setDownloadPending] = useState(false);
  const handleDownload = useCallback(async (f: GalleryItem) => {
    const path = f.path;
    if (!path) return;
    setDownloadPending(true);
    try {
      const res = await apiClient.get(path, { responseType: "blob" });
      const blob = res.data as Blob;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = getDownloadFileName(f);
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Download failed");
    } finally {
      setDownloadPending(false);
    }
  }, []);

  return (
    <>
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:px-6 lg:py-5">
          {/* Row 1: Tabs (left) + Upload (right), separate from filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
              {MEDIA_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id);
                    setPage(1);
                  }}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                    tab === t.id
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                      : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                  }`}
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openUpload}
              disabled={uploadMutation.isPending || uploadManyMutation.isPending}
              className="flex w-max shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {uploadMutation.isPending || uploadManyMutation.isPending
                ? "Uploading…"
                : "Upload"}
            </button>
          </div>

          {/* Row 2: Filters only — search, view toggle, per page */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            <div className="group relative w-full sm:w-64 md:w-80">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
              </div>
              <input
                type="text"
                placeholder="Search..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  title="List view"
                >
                  <ListIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  title="Grid view"
                >
                  <GridIcon className="h-4 w-4" />
                </button>
              </div>
              <select
                className="h-10 w-max min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <div className="min-h-[400px] flex-1">
          {isLoading ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
              <div className="relative">
                <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
              <p className="animate-pulse text-sm font-medium text-slate-500">
                Loading…
              </p>
            </div>
          ) : isError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
              <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Unable to load files
              </h3>
              <button
                onClick={() => refetch()}
                className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
              >
                Try Again
              </button>
            </div>
          ) : list.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
              <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                <FileText className="h-10 w-10 text-slate-300" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                No {tab === "images" ? "photos" : tab === "videos" ? "videos" : "files"}{" "}
                yet
              </h3>
              <p className="text-sm text-slate-500">
                {search.trim()
                  ? "No results match your search."
                  : "Upload a file to get started."}
              </p>
              {search.trim() ? (
                <button
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear search
                </button>
              ) : (
                <button
                  onClick={openUpload}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-blue-500"
                >
                  Upload
                </button>
              )}
            </div>
          ) : showAsGrid ? (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((f) => (
                <div
                  key={f.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        isDocItem(f) ? f.path && handleDownload(f) : setViewItem(f)
                      }
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 overflow-hidden hover:ring-2 hover:ring-blue-200"
                    >
                      {tab === "images" && f.thumbnail_path ? (
                        <ProfileImage
                          fill
                          src={f.thumbnail_path}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                          fallback={
                            <span className="flex h-10 w-10 items-center justify-center text-slate-600">
                              <FileText className="h-5 w-5" />
                            </span>
                          }
                        />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </button>
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium lowercase text-slate-600">
                      {fileTypeLabel(f)}
                    </span>
                  </div>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() =>
                        isDocItem(f) ? f.path && handleDownload(f) : setViewItem(f)
                      }
                      className="text-left w-full min-w-0"
                    >
                      <h3 className="truncate font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {fileName(f)}
                      </h3>
                    </button>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                        Date
                      </span>
                      <span className="text-xs text-slate-600">
                        {formatDate(f.test_date || f.created_at)}
                      </span>
                    </div>
                    <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                      {!isDocItem(f) && (
                        <button
                          type="button"
                          onClick={() => setViewItem(f)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      )}
                      {f.path && (
                        <button
                          type="button"
                          onClick={() => handleDownload(f)}
                          disabled={downloadPending}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors disabled:opacity-50"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => openEdit(f)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(f.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    <th
                      className="min-w-[180px] cursor-pointer px-6 py-4 font-semibold text-slate-600 first:pl-8 transition-colors hover:bg-slate-100/50"
                      onClick={() => handleSort("file_name")}
                    >
                      <div className="flex items-center gap-2">
                        Name
                        {sort === "file_name" &&
                          (sortDir === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-blue-500" />
                          ))}
                      </div>
                    </th>
                    <th className="px-6 py-4 font-semibold text-slate-600">Type</th>
                    <th
                      className="cursor-pointer px-6 py-4 font-semibold text-slate-600 transition-colors hover:bg-slate-100/50"
                      onClick={() => handleSort("test_date")}
                    >
                      <div className="flex items-center gap-2">
                        Date
                        {sort === "test_date" &&
                          (sortDir === "asc" ? (
                            <ChevronUp className="h-4 w-4 text-blue-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-blue-500" />
                          ))}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-right font-semibold text-slate-600 pr-6">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {list.map((f) => (
                    <tr key={f.id} className="group transition-all hover:bg-blue-50/30">
                      <td className="min-w-[180px] max-w-[320px] px-6 py-4 pl-8 font-medium text-slate-900">
                        <div className="flex min-w-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              isDocItem(f)
                                ? f.path && handleDownload(f)
                                : setViewItem(f)
                            }
                            className="flex min-w-0 items-center gap-2 text-left"
                          >
                            {tab === "images" && f.thumbnail_path ? (
                              <ProfileImage
                                fill
                                src={f.thumbnail_path}
                                alt=""
                                className="!h-9 !w-9 shrink-0 rounded-lg"
                                fallback={
                                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                    <FileText className="h-4 w-4" />
                                  </span>
                                }
                              />
                            ) : null}
                            <span
                              className="min-w-0 truncate hover:text-blue-600"
                              title={fileName(f)}
                            >
                              {fileName(f)}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium lowercase text-slate-600">
                          {fileTypeLabel(f)}
                        </span>
                      </td>
                      <td
                        className="whitespace-nowrap px-6 py-4 text-xs text-slate-600"
                        title={f.created_at ?? undefined}
                      >
                        {formatDate(f.test_date || f.created_at)}
                      </td>
                      <td className="px-6 py-4 pr-6 text-right">
                        <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                          {!isDocItem(f) && (
                            <button
                              onClick={() => setViewItem(f)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="View"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}
                          {f.path && (
                            <button
                              onClick={() => handleDownload(f)}
                              disabled={downloadPending}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => openEdit(f)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(f.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
              <span className="font-medium text-slate-900">{to}</span> of{" "}
              <span className="font-medium text-slate-900">{total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={!canPrev}
                onClick={() => canPrev && setPage((p) => p - 1)}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                disabled={!canNext}
                onClick={() => canNext && setPage((p) => p + 1)}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ResponsiveModal
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete file?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this file? This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              onClick={() => confirmDelete !== null && handleDelete(confirmDelete)}
              disabled={deleteMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* Update (edit) modal */}
      <ResponsiveModal
        open={editItem !== null}
        onOpenChange={(open) => {
          if (!open) setEditItem(null);
        }}
      >
        <ResponsiveModalContent className="md:max-w-md">
          <ResponsiveModalHeader>
            <ResponsiveModalTitle>Edit file</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Update file name or date.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 px-4 pb-4 md:px-0">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                File name
              </label>
              <input
                type="text"
                value={editForm.file_name}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, file_name: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Date
              </label>
              <input
                type="date"
                value={editForm.test_date}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, test_date: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpdateSubmit}
              disabled={updateMutation.isPending}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {updateMutation.isPending ? "Saving…" : "Save"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* View (preview) modal */}
      <ResponsiveModal
        open={viewItem !== null}
        onOpenChange={(open) => {
          if (!open) setViewItem(null);
        }}
      >
        <ResponsiveModalContent className="md:max-w-2xl">
          <ResponsiveModalHeader>
            <ResponsiveModalTitle className="truncate pr-8">
              {viewItem ? fileName(viewItem) : ""}
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {viewItem
                ? `${fileTypeLabel(viewItem)} · ${formatDate(viewItem.test_date || viewItem.created_at)}`
                : ""}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="px-4 pb-4 md:px-0">
            {viewItem &&
              (isImageItem(viewItem) && (viewItem.path ?? viewItem.thumbnail_path) ? (
                <div className="relative aspect-video min-h-[200px] w-full overflow-hidden rounded-xl bg-slate-100 m-auto flex items-center justify-center">
                  <ProfileImage
                    src={viewItem.path ?? viewItem.thumbnail_path ?? ""}
                    alt={fileName(viewItem)}
                    className="object-cover max-w-full max-h-[400px] m-auto"
                    fallback={
                      <span className="flex h-full w-full items-center justify-center text-slate-400">
                        <FileText className="h-12 w-12" />
                      </span>
                    }
                  />
                </div>
              ) : isVideoItem(viewItem) && (viewItem.path || videoBlobUrl) ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
                  {videoLoading ? (
                    <div className="flex aspect-video w-full items-center justify-center text-slate-400">
                      <span className="text-sm">Loading video…</span>
                    </div>
                  ) : (
                    <video
                      src={videoBlobUrl ?? undefined}
                      controls
                      className="h-full w-full object-contain"
                      playsInline
                    >
                      Your browser does not support the video tag.
                    </video>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-6">
                  <FileText className="h-16 w-16 text-slate-400" />
                  <p className="text-sm text-slate-600">
                    {viewItem.path
                      ? "Download to open this file"
                      : "No file path available"}
                  </p>
                  {viewItem.path && (
                    <button
                      type="button"
                      onClick={() => handleDownload(viewItem)}
                      disabled={downloadPending}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      {downloadPending ? "Downloading…" : "Download"}
                    </button>
                  )}
                </div>
              ))}
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            {viewItem?.path && (
              <button
                type="button"
                onClick={() => viewItem && handleDownload(viewItem)}
                disabled={downloadPending}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {downloadPending ? "Downloading…" : "Download"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewItem(null)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal
        open={uploadModalOpen}
        onOpenChange={(open) => {
          if (!open) setUploadProgress(null);
          setUploadModalOpen(open);
        }}
      >
        <ResponsiveModalContent className="md:max-w-md">
          <ResponsiveModalHeader>
            <ResponsiveModalTitle>Upload File</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Choose one or more files and set the date. All files use the same date.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <div className="space-y-4 px-4 pb-4 md:px-0">
            {isUploading && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-blue-600" />
                  <p className="text-sm font-medium text-blue-800">
                    {uploadProgress
                      ? `Uploading file ${uploadProgress.uploaded} of ${uploadProgress.total}`
                      : selectedFiles.length > 1
                        ? `Uploading ${selectedFiles.length} files…`
                        : "Uploading…"}
                  </p>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-[width] duration-300 ease-out"
                    style={{
                      width: uploadProgress
                        ? `${(uploadProgress.uploaded / uploadProgress.total) * 100}%`
                        : "0%",
                    }}
                  />
                </div>
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                File{selectedFiles.length > 1 ? "s" : ""}
              </label>
              <div
                {...getRootProps()}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 transition-colors ${
                  isUploading
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                    : isDragActive
                      ? "cursor-pointer border-blue-500 bg-blue-50"
                      : "cursor-pointer border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/80"
                }`}
              >
                <input {...getInputProps()} />
                <UploadCloud className="h-10 w-10 text-slate-400" />
                <p className="text-center text-sm font-medium text-slate-600">
                  {selectedFiles.length > 0
                    ? `${selectedFiles.length} file${selectedFiles.length === 1 ? "" : "s"} selected`
                    : isDragActive
                      ? "Drop files here"
                      : "Drop files here or click to browse"}
                </p>
                <p className="text-xs text-slate-400">
                  {tab === "images" && "Images"}
                  {tab === "videos" && "Videos"}
                  {tab === "documents" && "Documents (PDF, DOC, XLS, etc.)"}
                </p>
              </div>
              {selectedFiles.length > 0 && (
                <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
                  {selectedFiles.map((file, index) => (
                    <li
                      key={`${file.name}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-md bg-white px-2 py-1.5 text-sm text-slate-700"
                    >
                      <span className="min-w-0 truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSelectedFile(index);
                        }}
                        disabled={isUploading}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 disabled:pointer-events-none"
                        title="Remove"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {selectedFiles.length === 1 && (
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  File name (optional)
                </label>
                <input
                  type="text"
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  placeholder="Display name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Date
              </label>
              <input
                type="date"
                value={uploadTestDate}
                onChange={(e) => setUploadTestDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setUploadModalOpen(false)}
              disabled={isUploading}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUploadSubmit}
              disabled={
                selectedFiles.length === 0 ||
                uploadMutation.isPending ||
                uploadManyMutation.isPending
              }
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  {selectedFiles.length > 1
                    ? `Uploading ${selectedFiles.length} files…`
                    : "Uploading…"}
                </>
              ) : selectedFiles.length > 1 ? (
                `Upload ${selectedFiles.length} files`
              ) : (
                "Save"
              )}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </>
  );
}
