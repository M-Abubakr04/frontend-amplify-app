"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Save, Download, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useRunAnalyticsReport,
  useExportAnalyticsReport,
  useCreateAnalyticsReport,
  useUpdateAnalyticsReport,
  useDeleteAnalyticsReport,
} from "@/hooks/use-analytics";
import {
  defaultFilterState,
  filterStateFromReport,
  buildReportPayload,
  downloadBlob,
} from "@/helpers/analytics";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { ReportFilters } from "@/components/analytics/report-filters";
import { ReportResults } from "@/components/analytics/report-results";
import { SaveReportModal } from "@/components/analytics/save-report-modal";
import type { ReportBuilderProps, ReportFilterState } from "@/types/analytics";

export function ReportBuilder({ reportType, initialReport }: ReportBuilderProps) {
  const router = useRouter();
  const isExisting = initialReport != null;

  // ── Filter state ───────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<ReportFilterState>(
    initialReport
      ? filterStateFromReport(initialReport)
      : defaultFilterState(reportType.id),
  );

  // ── Sort state ─────────────────────────────────────────────────────────────
  const [sortField, setSortField] = useState(
    reportType.fields.find((f) => f.default_sort)?.sort_key ??
      reportType.fields.find((f) => f.default_sort)?.key ??
      "",
  );
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // ── User-controlled perPage ────────────────────────────────────────────────
  const [currentPerPage, setCurrentPerPage] = useState(10);

  // ── Modal state ────────────────────────────────────────────────────────────
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // ── Mutations ──────────────────────────────────────────────────────────────
  const runMutation = useRunAnalyticsReport();
  const exportMutation = useExportAnalyticsReport();
  const createMutation = useCreateAnalyticsReport();
  const updateMutation = useUpdateAnalyticsReport();
  const deleteMutation = useDeleteAnalyticsReport();

  // ── Derive display values from mutation result ─────────────────────────────
  // Avoids relying on .mutate() callbacks which React 18 Strict Mode drops on re-render.
  const hasRun = !runMutation.isIdle;
  const rows = runMutation.data?.data ?? [];
  const meta = runMutation.data?.meta;
  const total = meta?.total ?? 0;
  const perPage = Number(meta?.per_page) || currentPerPage;
  const page = meta?.current_page ?? 1;
  const totalPages = meta?.last_page ?? 1;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  // ── Run ────────────────────────────────────────────────────────────────────
  function runReport(p = 1, pp = currentPerPage) {
    const payload = buildReportPayload(filters, reportType.id, reportType.filters);
    if (sortField) {
      payload.sortBy = [{ name: sortField, dir: sortDir }];
    }
    runMutation.mutate({ payload, options: { page: p, perPage: pp } });
  }

  // Auto-run when loading an existing saved report
  useEffect(() => {
    if (isExisting) {
      runReport(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSort(field: string) {
    const newDir = sortField === field && sortDir === "asc" ? "desc" : "asc";
    setSortField(field);
    setSortDir(newDir);
    if (hasRun) {
      const payload = buildReportPayload(filters, reportType.id, reportType.filters);
      payload.sortBy = [{ name: field, dir: newDir }];
      runMutation.mutate({ payload, options: { page: 1, perPage: currentPerPage } });
    }
  }

  // ── Export ─────────────────────────────────────────────────────────────────
  function handleExport() {
    const payload = buildReportPayload(filters, reportType.id, reportType.filters);
    if (sortField) payload.sortBy = [{ name: sortField, dir: sortDir }];
    exportMutation.mutate(payload, {
      onSuccess: (blob) => {
        downloadBlob(blob, `${initialReport?.name ?? reportType.name}.csv`);
        toast.success("Report exported.");
      },
    });
  }

  // ── Save / Update ──────────────────────────────────────────────────────────
  function handleSaveConfirm(name: string, description: string) {
    const payload = buildReportPayload(filters, reportType.id, reportType.filters, {
      name,
      description,
    });

    if (isExisting) {
      updateMutation.mutate(
        { id: initialReport!.id, payload },
        {
          onSuccess: () => {
            setSaveModalOpen(false);
            toast.success("Report updated.");
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: (data) => {
          setSaveModalOpen(false);
          toast.success("Report saved.");
          const newId = data?.data?.id;
          if (newId) router.push(`/analytics/report/${newId}`);
        },
      });
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  function handleDelete() {
    if (!initialReport) return;
    deleteMutation.mutate(initialReport.id, {
      onSuccess: () => {
        toast.success("Report deleted.");
        router.push("/analytics/reports-list");
      },
    });
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      {/* ── Page title ── */}
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
              {initialReport?.name ?? reportType.name}
            </h1>
            {reportType.category && (
              <p className="mt-1 text-sm text-slate-500">{reportType.category}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={!hasRun || exportMutation.isPending}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              {exportMutation.isPending ? "Exporting..." : "Export"}
            </button>

            {!isExisting && (
              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                disabled={rows.length === 0}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                Save
              </button>
            )}

            {isExisting && (
              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                title="Rename"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />
                Rename
              </button>
            )}

            <button
              type="button"
              onClick={() => runReport(1)}
              disabled={runMutation.isPending}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-500 disabled:translate-y-0 disabled:opacity-70"
            >
              <Play className="h-4 w-4" />
              {runMutation.isPending ? "Running..." : "Run"}
            </button>

            {isExisting && (
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex flex-1 flex-col px-4 py-6 md:px-8 lg:px-10">
        {/* ── Report Filters card ── */}
        <div className=" rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Report Filters
            </span>
          </div>
          <div className="px-6 py-5">
            <ReportFilters
              reportType={reportType}
              filters={filters}
              onChange={setFilters}
            />
          </div>
        </div>

        {/* ── Report Details (table + chart) ── */}
        <ReportResults
          fields={reportType.fields}
          rows={rows}
          isLoading={runMutation.isPending}
          hasRun={hasRun}
          isError={runMutation.isError}
          errorMessage={
            (runMutation.error as { response?: { data?: { message?: string } } })
              ?.response?.data?.message ?? runMutation.error?.message
          }
          total={total}
          from={from}
          to={to}
          page={page}
          totalPages={totalPages}
          perPage={perPage}
          sortField={sortField}
          sortDir={sortDir}
          onPageChange={(p) => runReport(p, perPage)}
          onPerPageChange={(pp) => {
            setCurrentPerPage(pp);
            runReport(1, pp);
          }}
          onSort={handleSort}
          onRetry={() => runReport(1)}
        />

        {/* ── Save / Rename modal ── */}
        <SaveReportModal
          open={saveModalOpen}
          onOpenChange={setSaveModalOpen}
          mode={isExisting ? "update" : "save"}
          defaultName={initialReport?.name ?? ""}
          defaultDescription={initialReport?.description}
          isSaving={isSaving}
          onConfirm={handleSaveConfirm}
        />

        {/* ── Delete confirm ── */}
        <ResponsiveModal open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
          <ResponsiveModalContent>
            <ResponsiveModalHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <ResponsiveModalTitle>Report deletion confirmation</ResponsiveModalTitle>
              <ResponsiveModalDescription>
                Please confirm report(s) deletion confirmation. If you will proceed with
                this action, data will be removed without ability to restore it.
              </ResponsiveModalDescription>
            </ResponsiveModalHeader>
            <ResponsiveModalFooter className="flex-row gap-3">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </button>
            </ResponsiveModalFooter>
          </ResponsiveModalContent>
        </ResponsiveModal>
      </div>
    </>
  );
}
