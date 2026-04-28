"use client";

import { useState, useEffect, useRef } from "react";
import type { UserFormModalProps } from "@/types/users";
import {
  useUserById,
  useUserFormFields,
  useCreateUser,
  useUpdateUser,
} from "@/hooks/use-users";
import { addCrmMapping } from "@/hooks/use-crm";
import { toast } from "sonner";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { MultiSelectDropdown } from "@/components/ui/multi-select-dropdown";

export function UserFormModal({
  open,
  onOpenChange,
  user,
  onSuccess,
  crmCreateBridge = null,
}: UserFormModalProps) {
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [type, setType] = useState("");
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);
  const hasInitialized = useRef(false);

  const { data: fieldsData } = useUserFormFields();
  const { data: userDetail, isLoading: detailLoading } = useUserById(
    open && user ? user.id : null,
  );
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();

  const createTypeOptions =
    fieldsData?.data?.find((f) => f.name === "type")?.options ?? [];
  const detailTypeField = (
    userDetail as { _typeField?: { options?: { name: string; title: string }[] } }
  )?._typeField;
  const detailTypeOptions = detailTypeField?.options ?? [];

  const typeOptions =
    user && userDetail && detailTypeOptions.length > 0
      ? detailTypeOptions.map((opt, i) => ({ id: i, title: opt.title, name: opt.name }))
      : createTypeOptions;

  const groupOptions =
    fieldsData?.data?.find((f) => f.name === "groups")?.options ?? [];

  useEffect(() => {
    if (!open) {
      hasInitialized.current = false;
      return;
    }
    if (user && userDetail) {
      const typeValue = userDetail.type ?? userDetail.role ?? "";
      const detailOpts = detailTypeField?.options ?? [];
      const createOpts =
        fieldsData?.data?.find((f) => f.name === "type")?.options ?? [];
      const resolvedType =
        detailOpts.length > 0
          ? (detailOpts.find(
              (opt) =>
                opt.name === typeValue ||
                opt.name.toLowerCase() === typeValue.toLowerCase(),
            )?.title ?? typeValue)
          : (createOpts.find(
              (opt) => opt.title.toLowerCase() === typeValue.toLowerCase(),
            )?.title ?? typeValue);
      const groupIds = Array.isArray(userDetail.groups)
        ? userDetail.groups
            .map((g) =>
              typeof g === "object" && g && "id" in g
                ? (g as { id: number }).id
                : Number(g),
            )
            .filter(Boolean)
        : [];
      queueMicrotask(() => {
        setEmail(userDetail.email ?? "");
        setFirstName(userDetail.first_name ?? "");
        setLastName(userDetail.last_name ?? "");
        setType(resolvedType);
        setSelectedGroups(groupIds);
      });
      hasInitialized.current = true;
    } else if (!user && crmCreateBridge && createTypeOptions.length > 0) {
      const { single } = crmCreateBridge;
      const rawType = String(single.type ?? single.role ?? "").toLowerCase();
      const matchedType = createTypeOptions.find(
        (opt: { name?: string; title: string }) => {
          const name = String(opt.name ?? "").toLowerCase();
          const title = String(opt.title).toLowerCase();
          return (
            (name && name === rawType) ||
            title === rawType ||
            title === rawType.replace(/_/g, " ")
          );
        },
      );
      let groupIds: number[] = [];
      const g = single.groups;
      if (Array.isArray(g)) {
        groupIds = g
          .map((x) =>
            typeof x === "object" && x && "id" in x
              ? (x as { id: number }).id
              : Number(x),
          )
          .filter((n) => Number.isFinite(n) && n > 0);
      }
      queueMicrotask(() => {
        setEmail(String(single.email ?? "").trim());
        setFirstName(String(single.first_name ?? "").trim());
        setLastName(String(single.last_name ?? "").trim());
        setType(matchedType?.title ?? createTypeOptions[0]?.title ?? "");
        setSelectedGroups(groupIds);
      });
      hasInitialized.current = true;
    } else if (!user && !crmCreateBridge) {
      queueMicrotask(() => {
        setEmail("");
        setFirstName("");
        setLastName("");
        setType("");
        setSelectedGroups([]);
      });
      hasInitialized.current = true;
    }
    // Options read inside effect; stable deps to avoid infinite loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user, userDetail, crmCreateBridge, createTypeOptions]);

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    if (!trimmedEmail) {
      toast.error("Email is required");
      return;
    }
    if (!trimmedFirst) {
      toast.error("First name is required");
      return;
    }
    if (!type) {
      toast.error("Type is required");
      return;
    }
    if (selectedGroups.length === 0) {
      toast.error("At least one group is required");
      return;
    }
    // Convert type title back to lowercase name for API
    let typeValue = type.toLowerCase();
    if (detailTypeOptions.length > 0) {
      const matchedOption = detailTypeOptions.find((opt) => opt.title === type);
      typeValue = matchedOption?.name ?? type.toLowerCase();
    } else {
      const matchedOption = createTypeOptions.find((opt) => opt.title === type);
      typeValue = matchedOption?.title?.toLowerCase() ?? type.toLowerCase();
    }
    try {
      if (user) {
        await updateMutation.mutateAsync({
          id: user.id,
          email: trimmedEmail,
          first_name: trimmedFirst,
          last_name: trimmedLast,
          type: typeValue,
          groups: selectedGroups,
        });
        toast.success("User updated successfully");
      } else {
        const bridge = crmCreateBridge;
        const created = await createMutation.mutateAsync({
          email: trimmedEmail,
          first_name: trimmedFirst,
          last_name: trimmedLast,
          type: typeValue,
          groups: selectedGroups,
        });
        if (bridge && created?.id) {
          try {
            await addCrmMapping(bridge.accountId, bridge.crmIdentifier, "users", {
              internal_id: created.id,
              external_id: bridge.externalId,
            });
          } catch {
            toast.error(
              "User saved but GMS mapping failed — add it under Account → GMS.",
            );
          }
        }
        toast.success("User created successfully");
      }
      onSuccess();
    } catch {
      // Error toast in hook
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isEdit = !!user;
  const isLoadingForm = isEdit && detailLoading;

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>
            {isEdit ? "Edit User" : "Create User"}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription>
            {isEdit
              ? "Update user details. Email cannot be changed."
              : "Fill in the details below."}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoadingForm ? (
          <div className="flex items-center justify-center py-10">
            <div className="relative">
              <div className="h-8 w-8 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
          </div>
        ) : (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 md:px-0">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => !isEdit && setEmail(e.target.value)}
                readOnly={isEdit}
                placeholder="user@example.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 read-only:bg-slate-50 read-only:text-slate-500 read-only:cursor-not-allowed"
              />
              {isEdit && (
                <p className="text-xs text-slate-500">
                  Email cannot be changed when editing.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">First name</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Last name</label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Select type...</option>
                {typeOptions.map((opt, i) => (
                  <option
                    key={opt.id ?? (opt as { name?: string }).name ?? opt.title ?? i}
                    value={opt.title}
                  >
                    {opt.title}
                  </option>
                ))}
              </select>
            </div>
            {groupOptions.length > 0 && (
              <MultiSelectDropdown
                label="Groups"
                placeholder="Select at least one group..."
                options={groupOptions}
                selected={selectedGroups}
                onChange={setSelectedGroups}
              />
            )}
          </div>
        )}

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-medium md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving || isLoadingForm}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {isSaving ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
