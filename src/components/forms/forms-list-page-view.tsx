"use client";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  GridIcon,
  ListIcon,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Form } from "@/types/form";
import {
  fetchFormPdf,
  useCreateForm,
  useDeleteForm,
  useDeleteForms,
  useFormDetail,
  useForms,
  useUpdateForm,
} from "@/hooks/use-forms";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useRouter } from "next/navigation";

export function FormsPageView() {
  const isMobile = useIsMobile();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [sort, setSort] = useState("name");
  const [sortBy, setSortBy] = useState("asc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [printing, setPrinting] = useState(false);
  const {
    data: FormList,
    isLoading,
    isError,
    refetch,
  } = useForms({ search: search ?? "", page, perPage, sort, sortBy });
  const deleteForm = useDeleteForm();
  const deleteForms = useDeleteForms();

  const toggleSelection = (id: number) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const clearSelection = () => setSelectedIds([]);
  const isSelected = (id: number) => selectedIds.includes(id);

  const handleBulkDelete = () => {
    deleteForms.mutate(selectedIds, {
      onSuccess: () => {
        clearSelection();
        setBulkDeleteOpen(false);
      },
    });
  };

  const filteredForms = useMemo(() => {
    return FormList?.forms || [];
  }, [FormList?.forms]);

  const totalPages = Math.ceil(filteredForms.length / perPage);
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const from = filteredForms.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, filteredForms.length);

  const pagedForms = useMemo(() => {
    return filteredForms.slice((page - 1) * perPage, page * perPage);
  }, [filteredForms, page, perPage]);

  const isAllPageSelected =
    pagedForms.length > 0 && pagedForms.every((f) => selectedIds.includes(f.id));
  const selectAllOnPage = () => setSelectedIds(pagedForms.map((f) => f.id));

  const handleDuplicate = (id: number) => {
    router.push(`/forms/create?from=${id}`);
  };

  const handlePrint = async (id: number) => {
    try {
      setPrinting(true);
      const path = await fetchFormPdf(id);
      setPrinting(false);
      if (path) {
        window.open(path, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Unable to generate PDF. Please try again.");
      }
    } catch {
      toast.error("Unable to generate PDF. Please try again.");
      setPrinting(false);
    }
  };

  const handleSort = (field: string) => {
    if (sort === field) {
      setSortBy(sortBy === "asc" ? "desc" : "asc");
    } else {
      setSort(field);
      setSortBy("asc");
    }
    setPage(1);
  };

  const handleDeleteForm = async (id: number) => {
    if (!id) return;
    try {
      await deleteForm.mutateAsync(id);
      toast.success("Form deleted successfully");
      setConfirmDelete(null);
    } catch {
      // Error toast is handled by the mutation hook
    }
  };

  return (
    <div>
      <div className="relative z-0 px-4 pt-8 md:px-8 lg:px-10">
        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Forms</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your organization&apos;s training forms and assignments.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  router.push("/forms/create");
                }}
                className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30"
              >
                <Plus className="h-4 w-4" />
                <span>Create Form</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
            <div className="group relative w-full sm:w-64 md:w-80">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-blue-500" />
              </div>
              <input
                type="text"
                placeholder="Search forms..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden h-8 w-px bg-slate-200 sm:block" />
              <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  title="Table view"
                >
                  <ListIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("grid")}
                  className={`rounded-lg p-1.5 transition-all ${viewMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  title="Grid view"
                >
                  <GridIcon className="h-4 w-4" />
                </button>
              </div>
              <select
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50, 100].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="min-h-[400px] flex-1">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-100"></div>
                  <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                </div>
                <p className="animate-pulse text-sm font-medium text-slate-500">
                  Loading forms...
                </p>
              </div>
            ) : isError ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
                <div className="rounded-full bg-red-50 p-4 ring-8 ring-red-50/50">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    Unable to load forms
                  </h3>
                  <p className="mx-auto max-w-xs text-sm text-slate-500">
                    We couldn&apos;t connect to the server. Please check your internet
                    connection.
                  </p>
                </div>
                <button
                  onClick={() => refetch()}
                  className="mt-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  Try Again
                </button>
              </div>
            ) : filteredForms.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                  <Users className="h-10 w-10 text-slate-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-900">
                    No forms found
                  </h3>
                  <p className="text-sm text-slate-500">
                    We couldn&apos;t find any results matching your criteria.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : effectiveViewMode === "list" ? (
              <div className="overflow-x-auto">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="w-10 px-2 py-4 pl-4">
                        <button
                          type="button"
                          onClick={() =>
                            isAllPageSelected ? clearSelection() : selectAllOnPage()
                          }
                          className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                          aria-label={isAllPageSelected ? "Deselect all" : "Select all"}
                        >
                          {isAllPageSelected ? <Check className="h-3.5 w-3.5" /> : null}
                        </button>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 first:pl-8 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("name")}
                      >
                        <div className="flex items-center gap-2">
                          Name
                          {sort === "name" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${sortBy === "desc" ? "rotate-180" : "rotate-0 "}`}
                            />
                          )}{" "}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 first:pl-8 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("access")}
                      >
                        <div className="flex items-center gap-2">
                          Access
                          {sort === "access" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${sortBy === "desc" ? "rotate-180" : "rotate-0 "}`}
                            />
                          )}{" "}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 first:pl-8 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("page")}
                      >
                        <div className="flex items-center gap-2">
                          Pages
                          {sort === "page" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${sortBy === "desc" ? "rotate-180" : "rotate-0 "}`}
                            />
                          )}{" "}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("created_by")}
                      >
                        <div className="flex items-center gap-2">
                          Created By
                          {sort === "created_by" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${sortBy === "desc" ? "rotate-180" : "rotate-0 "}`}
                            />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 font-semibold text-slate-600 cursor-pointer hover:bg-slate-100/50 transition-colors"
                        onClick={() => handleSort("created_at")}
                      >
                        <div className="flex items-center gap-2">
                          Created Date
                          {sort === "created_at" && (
                            <ChevronUp
                              className={`h-4 w-4 text-blue-500 transition duration-200 ${sortBy === "desc" ? "rotate-180" : "rotate-0 "}`}
                            />
                          )}
                        </div>
                      </th>
                      <th className="px-6 py-4 font-semibold text-slate-600">
                        <div className="flex items-center gap-2">Profiles Assigned</div>
                      </th>
                      <th className="px-6 py-4 text-left font-semibold text-slate-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pagedForms.map((form, idx) => (
                      <tr
                        key={form.id}
                        className="group transition-all hover:bg-blue-50/30"
                        style={{ animationDelay: `${idx * 30}ms` }}
                      >
                        <td className="w-10 px-2 py-4 pl-4">
                          <button
                            type="button"
                            onClick={() => toggleSelection(form.id)}
                            className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100"
                            aria-label={isSelected(form.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(form.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                        </td>
                        <td className="px-6 py-4 pl-8">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => router.push(`/forms/edit/${form.id}`)}
                              className="text-left font-semibold text-slate-900 hover:text-blue-600"
                            >
                              {form.name}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600 line-clamp-1">
                            {form.access || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {form.page?.length ? (
                              form.page.map((s, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
                                >
                                  {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs italic text-slate-400">
                                None
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-semibold text-slate-700">
                            {form.created_by}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            {new Date(form.created_at).toLocaleDateString("en-GB")}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            {form.profiles_assigned || "-"}
                          </div>
                        </td>
                        <td className="pl-0 py-4 pr-6 text-right">
                          <div className="flex transform items-center justify-start gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                            <button
                              onClick={() => {
                                router.push(`/forms/edit/${form.id}`);
                              }}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              title="Edit Form"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(form.id)}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Print"
                              onClick={() => handlePrint(form.id)}
                              disabled={printing}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(form.id)}
                              className="flex h-7 w-7 items-center justify-start rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Form"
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
            ) : (
              <>
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-blue-50/80 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setBulkDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-sm font-medium text-slate-600 underline hover:text-slate-800"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pagedForms.map((form, idx) => (
                    <div
                      key={form.id}
                      className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSelection(form.id)}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-600 hover:bg-slate-100 mt-0.5"
                            aria-label={isSelected(form.id) ? "Deselect" : "Select"}
                          >
                            {isSelected(form.id) ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                          </button>
                          <h3 className="truncate font-bold">
                            <button
                              type="button"
                              onClick={() => router.push(`/forms/edit/${form.id}`)}
                              className="text-left text-slate-900 hover:text-blue-600"
                            >
                              {form.name}
                            </button>
                          </h3>
                        </div>
                      </div>
                      <div className="mt-4">
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500 h-8">
                          Profiles Assigned: {form.profiles_assigned || "None"}
                        </p>
                      </div>
                      <div className="mt-0 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">
                            Pages
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {form.page && form.page.length > 0 ? (
                              <>
                                {form.page.slice(0, 2).map((p, i) => (
                                  <div
                                    key={i}
                                    className="px-2 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600 ring-1 ring-white shadow-sm whitespace-nowrap"
                                  >
                                    {p}
                                  </div>
                                ))}

                                {form.page.length > 2 && (
                                  <div className="px-2 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-1 ring-white shadow-sm">
                                    +{form.page.length - 2}
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="px-2 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 ring-1 ring-white shadow-sm">
                                No pages
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          <button
                            onClick={() => {
                              router.push(`/forms/edit/${form.id}`);
                            }}
                            className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => handleDuplicate(form.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Print"
                            onClick={() => handlePrint(form.id)}
                            disabled={printing}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(form.id)}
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
              </>
            )}
          </div>

          {/* Pagination */}
          {filteredForms.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-900">{from}</span> to{" "}
                <span className="font-medium text-slate-900">{to}</span> of{" "}
                <span className="font-medium text-slate-900">
                  {FormList?.total || filteredForms.length}
                </span>{" "}
                results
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
      </div>

      {/* Delete Confirmation */}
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
            <ResponsiveModalTitle>Delete Form?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this form? This action cannot be undone.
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
              onClick={() => confirmDelete !== null && handleDeleteForm(confirmDelete)}
              disabled={deleteForm.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteForm.isPending ? "Deleting..." : "Delete form"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      {/* Bulk Delete Confirmation */}
      <ResponsiveModal
        open={bulkDeleteOpen}
        onOpenChange={(open) => {
          if (!open) setBulkDeleteOpen(false);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>
              Delete {selectedIds.length} form(s)?
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              onClick={() => setBulkDeleteOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={deleteForms.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteForms.isPending ? "Deleting..." : "Delete"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
