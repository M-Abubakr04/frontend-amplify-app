"use client";

import { useParams } from "next/navigation";
import { useState, useMemo } from "react";
import {
  useProfileDetail,
  useSaveProfileNote,
  useProfileNotesList,
  useProfileNote,
  useCreateProfileNote,
  useUpdateProfileNote,
  useDeleteProfileNotes,
  useProfileMetrics,
  useProfileExercises,
} from "@/hooks/use-profile-detail";
import type { ProfileMetricItem } from "@/types/profiles";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import {
  StickyNote,
  BookOpen,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Pencil,
  List as ListIcon,
  LayoutGrid as GridIcon,
} from "lucide-react";
import type { ProfileNoteItem } from "@/types/profiles";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatDate } from "@/lib/date-utils";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import {
  JOURNAL_SORT_COLUMNS,
  getNoteCategory,
  getNoteMetricExercise,
  getNoteUser,
  type MetricOption,
} from "@/helpers/notes";
import { NoteFormFields } from "@/components/notes/note-form-fields";
import { NotepadEditor } from "../notes/NotepadEditor";

export function ProfileIdNotesPageView() {
  const isMobile = useIsMobile();
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;

  const [activeTab, setActiveTab] = useState<"notepad" | "journal">("notepad");
  const [journalPage, setJournalPage] = useState(1);
  const [journalPerPage, setJournalPerPage] = useState(10);
  const [journalSort, setJournalSort] = useState<string>("note_date");
  const [journalDir, setJournalDir] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const effectiveViewMode = isMobile ? "grid" : viewMode;
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<number | null>(null);

  const { data: profile, isLoading: profileLoading } = useProfileDetail(profileId);
  const saveNoteMutation = useSaveProfileNote(profileId);
  const { data: profileMetrics = [] } = useProfileMetrics(profileId);
  const { data: profileExercises = [] } = useProfileExercises(profileId, {
    page: 1,
    perPage: 1000,
  });
  const { data: notesData, isLoading: notesLoading } = useProfileNotesList(profileId, {
    page: journalPage,
    perPage: journalPerPage,
    sort: journalSort,
    dir: journalDir,
  });
  const { data: editingNote, isLoading: editingNoteLoading } = useProfileNote(
    profileId,
    editingNoteId,
    noteModalOpen && !!editingNoteId,
  );
  const createNoteMutation = useCreateProfileNote(profileId);
  const updateNoteMutation = useUpdateProfileNote(profileId);
  const deleteNotesMutation = useDeleteProfileNotes(profileId);

  const notes = notesData?.data ?? [];
  const meta = notesData?.meta;
  const total = meta?.total ?? 0;
  const lastPage = meta?.last_page ?? 1;
  const from = total === 0 ? 0 : (journalPage - 1) * journalPerPage + 1;
  const to = Math.min(journalPage * journalPerPage, total);

  const metricOptions: MetricOption[] = useMemo(() => {
    const general: MetricOption = {
      title: "General",
      metric: "General",
      metric_id: null,
    };
    const fromMetrics = (profileMetrics as ProfileMetricItem[])
      .filter((m) => m.is_show === 1)
      .map((m) => ({
        title: m.metric ?? String(m.metric_id),
        metric: m.metric ?? String(m.metric_id),
        metric_id: m.metric_id,
      }));
    return [general, ...fromMetrics];
  }, [profileMetrics]);

  const notepadKey =
    profileId != null ? `${profileId}-${profile ? "loaded" : "loading"}` : "none";

  const handleNoteModalOpenChange = (open: boolean) => {
    if (!open) setEditingNoteId(null);
    setNoteModalOpen(open);
  };

  const handleSort = (key: string) => {
    setJournalSort(key);
    setJournalDir((d) => (journalSort === key && d === "desc" ? "asc" : "desc"));
    setJournalPage(1);
  };

  const openCreateNote = () => {
    setEditingNoteId(null);
    setNoteModalOpen(true);
  };

  const openEditNote = (noteId: number) => {
    setEditingNoteId(noteId);
    setNoteModalOpen(true);
  };

  const handleConfirmDelete = (noteId: number) => {
    setConfirmDeleteNoteId(noteId);
  };

  const handleExecuteDelete = () => {
    if (confirmDeleteNoteId == null) return;
    deleteNotesMutation.mutate([confirmDeleteNoteId], {
      onSuccess: () => setConfirmDeleteNoteId(null),
    });
  };

  const handleSaveNoteFromForm = (payload: {
    note_date: string;
    note_text: string;
    metric_id: number | null;
    exercise_id: number | null;
    is_private: number;
  }) => {
    if (editingNoteId && editingNote) {
      updateNoteMutation.mutate(
        { id: editingNoteId, ...payload },
        {
          onSuccess: () => {
            setNoteModalOpen(false);
            setEditingNoteId(null);
          },
        },
      );
    } else {
      createNoteMutation.mutate(payload, {
        onSuccess: () => {
          setNoteModalOpen(false);
          setEditingNoteId(null);
        },
      });
    }
  };

  const noteFormKey = editingNoteId
    ? editingNote
      ? `edit-${editingNote.id}`
      : "edit-loading"
    : "create";
  const isNoteFormSaving =
    createNoteMutation.isPending ||
    updateNoteMutation.isPending ||
    (!!editingNoteId && editingNoteLoading);

  if (profileLoading) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex h-full min-h-[400px] flex-col items-center justify-center gap-4 py-20">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
            <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
          <p className="animate-pulse text-sm font-medium text-slate-500">
            Loading notes...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1 rounded-xl bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("notepad")}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  activeTab === "notepad"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                <StickyNote className="h-4 w-4" />
                Notepad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("journal")}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  activeTab === "journal"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5"
                    : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Journal
              </button>
            </div>
          </div>
          {activeTab === "journal" && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="hidden h-8 w-px bg-slate-200 sm:block" />
              <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg p-1.5 transition-all ${viewMode === "list" ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  title="Table view"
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
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                value={journalPerPage}
                onChange={(e) => {
                  setJournalPerPage(Number(e.target.value));
                  setJournalPage(1);
                }}
              >
                {PER_PAGE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={openCreateNote}
                disabled={createNoteMutation.isPending}
                className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-600/30 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>Create Note</span>
              </button>
            </div>
          )}
        </div>

        {activeTab === "notepad" && (
          <div className="flex flex-1 flex-col p-4 lg:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
              <StickyNote className="h-5 w-5 text-slate-500" />
              Notepad
            </h2>
            <NotepadEditor
              key={notepadKey}
              initialText={profile?.notepad_text ?? ""}
              onSave={(text) => saveNoteMutation.mutate({ notepad_text: text })}
              isSaving={saveNoteMutation.isPending}
            />
          </div>
        )}

        {activeTab === "journal" && (
          <>
            <div className="min-h-[400px] flex-1">
              {notesLoading ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 py-20">
                  <div className="relative">
                    <div className="h-12 w-12 rounded-full border-4 border-slate-100" />
                    <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                  </div>
                  <p className="animate-pulse text-sm font-medium text-slate-500">
                    Loading notes...
                  </p>
                </div>
              ) : notes.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 py-24 text-center">
                  <div className="rounded-full bg-slate-50 p-6 ring-8 ring-slate-50/50">
                    <BookOpen className="h-10 w-10 text-slate-300" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    No journal notes
                  </h3>
                  <p className="text-sm text-slate-500">
                    You do not have saved notes. Create your note now.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateNote}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    Create Note
                  </button>
                </div>
              ) : effectiveViewMode === "list" ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {JOURNAL_SORT_COLUMNS.map((col) => (
                          <th
                            key={col.key}
                            className="cursor-pointer px-6 py-4 font-semibold text-slate-600 first:pl-8 transition-colors hover:bg-slate-100/50"
                            onClick={() => handleSort(col.key)}
                          >
                            <div className="flex items-center gap-2">
                              {col.label}
                              {journalSort === col.key &&
                                (journalDir === "asc" ? (
                                  <ChevronUp className="h-4 w-4 text-blue-500" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-blue-500" />
                                ))}
                            </div>
                          </th>
                        ))}
                        <th className="px-6 py-4 text-right font-semibold text-slate-600">
                          {" "}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {notes.map((note: ProfileNoteItem) => (
                        <tr
                          key={note.id}
                          className="group transition-all hover:bg-blue-50/30"
                        >
                          <td className="px-6 py-4 pl-8 font-medium text-slate-900">
                            {formatDate(note.note_date)}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {getNoteCategory(note)}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {getNoteMetricExercise(note)}
                          </td>
                          <td
                            className="max-w-xs truncate px-6 py-4 text-slate-600"
                            title={note.note_text ?? undefined}
                          >
                            {note.note_text ?? "—"}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {getNoteUser(note)}
                          </td>
                          <td className="px-6 py-4 pr-6 text-right">
                            <div className="flex transform items-center justify-end gap-1 opacity-100 transition-all md:translate-x-1 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => openEditNote(note.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                                title="Edit note"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(note.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                title="Delete note"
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
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {notes.map((note: ProfileNoteItem) => (
                    <div
                      key={note.id}
                      className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium lowercase text-slate-600">
                          {getNoteCategory(note)}
                        </span>
                      </div>
                      <div className="mt-4">
                        <h3 className="font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                          {formatDate(note.note_date)}
                        </h3>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {getNoteMetricExercise(note)}
                        </p>
                        <p
                          className="mt-1 line-clamp-2 text-xs text-slate-400"
                          title={note.note_text ?? undefined}
                        >
                          {note.note_text ?? "—"}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                            User
                          </span>
                          <span className="truncate text-xs font-medium text-slate-700">
                            {getNoteUser(note)}
                          </span>
                        </div>
                        <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => openEditNote(note.id)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                            title="Edit note"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(note.id)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Delete note"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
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
                    disabled={journalPage <= 1}
                    onClick={() => journalPage > 1 && setJournalPage((p) => p - 1)}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  <button
                    disabled={journalPage >= lastPage}
                    onClick={() =>
                      journalPage < lastPage && setJournalPage((p) => p + 1)
                    }
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ResponsiveModal
        open={confirmDeleteNoteId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteNoteId(null);
        }}
      >
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <ResponsiveModalTitle>Delete Note?</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Are you sure you want to delete this note? This action cannot be undone.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setConfirmDeleteNoteId(null)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteDelete}
              disabled={deleteNotesMutation.isPending}
              className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 md:flex-none md:px-4"
            >
              {deleteNotesMutation.isPending ? "Deleting..." : "Delete Note"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>

      <ResponsiveModal open={noteModalOpen} onOpenChange={handleNoteModalOpenChange}>
        <ResponsiveModalContent className="md:max-w-lg">
          <ResponsiveModalHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              {editingNoteId ? (
                <Pencil className="h-6 w-6" />
              ) : (
                <Plus className="h-6 w-6" />
              )}
            </div>
            <ResponsiveModalTitle>
              {editingNoteId ? "Update" : "Create"} Note
            </ResponsiveModalTitle>
            <ResponsiveModalDescription>
              {editingNoteId
                ? "Edit this journal note."
                : "Add a dated note for this profile."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>
          <NoteFormFields
            key={noteFormKey}
            editingNote={editingNoteId && editingNote ? editingNote : null}
            metricOptions={metricOptions}
            profileExercises={profileExercises}
            onSave={handleSaveNoteFromForm}
            isSaving={isNoteFormSaving}
            onClose={() => handleNoteModalOpenChange(false)}
          />
        </ResponsiveModalContent>
      </ResponsiveModal>
    </div>
  );
}
