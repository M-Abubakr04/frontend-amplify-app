"use client";

import { Pencil } from "lucide-react";

import type { SalesFieldEditModalProps } from "@/types/sales";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { SalesFieldEditModalFields } from "@/components/sales/sales-field-edit-modal-fields";

export function SalesFieldEditModal({
  open,
  onOpenChange,
  title,
  description,
  initialValue,
  placeholder,
  isSaving,
  onSave,
  fieldType,
  minValue,
}: SalesFieldEditModalProps) {
  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Pencil className="h-6 w-6" aria-hidden />
          </div>
          <ResponsiveModalTitle>{title}</ResponsiveModalTitle>
          {description ? (
            <ResponsiveModalDescription>{description}</ResponsiveModalDescription>
          ) : null}
        </ResponsiveModalHeader>
        {open ? (
          <SalesFieldEditModalFields
            key={`${fieldType}-${initialValue}`}
            initialValue={initialValue}
            placeholder={placeholder}
            fieldType={fieldType}
            isSaving={isSaving}
            minValue={minValue}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        ) : null}
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
