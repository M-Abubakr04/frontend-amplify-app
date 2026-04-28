"use client";

import { useCallback, useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { useReassignThread } from "@/hooks/use-messaging";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";

interface ReassignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  threadId: number;
  clientName: string;
  currentTrainerName: string | null;
}

const MOCK_TRAINERS = [
  { id: 789, name: "Mike Smith" },
  { id: 890, name: "Jane Doe" },
  { id: 891, name: "Alex Johnson" },
  { id: 892, name: "Chris Lee" },
  { id: 893, name: "Pat Rivera" },
];

export function ReassignModal({
  open,
  onOpenChange,
  threadId,
  clientName,
  currentTrainerName,
}: ReassignModalProps) {
  const [selectedTrainerId, setSelectedTrainerId] = useState<number | "">("");
  const [notifyClient, setNotifyClient] = useState(true);
  const [reason, setReason] = useState("");

  const reassign = useReassignThread();
  const isReassigning = reassign.isPending;
  const canSubmit = selectedTrainerId !== "" && !isReassigning;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setSelectedTrainerId("");
        setReason("");
        setNotifyClient(true);
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  const handleSubmit = useCallback(() => {
    if (!canSubmit || !selectedTrainerId) return;

    const selectedTrainer = MOCK_TRAINERS.find((t) => t.id === selectedTrainerId);

    reassign.mutate(
      {
        threadId,
        newTrainerId: selectedTrainerId,
        newTrainerName: selectedTrainer?.name,
        reason: reason.trim() || undefined,
        notifyClient,
      },
      {
        onSuccess: () => {
          handleOpenChange(false);
        },
      },
    );
  }, [
    canSubmit,
    selectedTrainerId,
    threadId,
    reason,
    notifyClient,
    reassign,
    handleOpenChange,
  ]);

  const availableTrainers = MOCK_TRAINERS.filter((t) => t.name !== currentTrainerName);

  return (
    <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <UserRoundPlus className="h-6 w-6" />
          </div>
          <ResponsiveModalTitle>Reassign Conversation</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Reassign {clientName}&apos;s conversation to a different user.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 md:px-0">
          <p className="text-sm text-slate-500">
            Current user:{" "}
            <span className="font-medium text-slate-700">
              {currentTrainerName ?? "Unassigned"}
            </span>
          </p>

          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">New User</label>
            <select
              value={selectedTrainerId}
              onChange={(e) =>
                setSelectedTrainerId(e.target.value ? Number(e.target.value) : "")
              }
              disabled={isReassigning}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            >
              <option value="">Select a user...</option>
              {availableTrainers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">
              Reason <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="User leaving company, schedule change..."
              rows={2}
              disabled={isReassigning}
              className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
            />
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={notifyClient}
              onChange={(e) => setNotifyClient(e.target.checked)}
              disabled={isReassigning}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-slate-700">
              Notify client about the change{" "}
              <span className="text-slate-400">(recommended)</span>
            </span>
          </label>
        </div>

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            onClick={() => handleOpenChange(false)}
            disabled={isReassigning}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {isReassigning ? "Reassigning..." : "Reassign Thread"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
