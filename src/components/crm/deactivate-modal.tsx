"use client";

import { useRouter } from "next/navigation";
import { useDeactivateCrm } from "@/hooks/use-crm";
import { Button } from "@/components/ui/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
} from "@/components/ui/responsive-modal";
import type { DeactivateModalProps } from "@/types/crm";

export function DeactivateModal({
  open,
  onOpenChange,
  crm,
  accountId,
}: DeactivateModalProps) {
  const router = useRouter();
  const deactivate = useDeactivateCrm();

  const handleDeactivate = async () => {
    await deactivate.mutateAsync({ accountId, crmId: crm.id });
    onOpenChange(false);
    router.push("/account/billing");
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Disable GMS Integration</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Disabling GMS integration will stop all syncing between TrainerMetrics and
            your GMS. You can re-enable it later from the billing page.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>
        <ResponsiveModalFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeactivate}
            disabled={deactivate.isPending}
          >
            {deactivate.isPending ? "Disabling…" : "Disable"}
          </Button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
