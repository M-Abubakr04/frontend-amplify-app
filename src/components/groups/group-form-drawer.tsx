"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, X as XIcon } from "lucide-react";
import type { GroupFormProps } from "@/types/groups";
import {
  useCreateGroup,
  useUpdateGroup,
  useGroupFormFields,
  useGroupDetail,
  useUploadFile,
  resolveLogoUrl,
  getLocalGroup,
} from "@/hooks/use-groups";
import { addCrmMapping } from "@/hooks/use-crm";
import { useOnlineStatus } from "@/lib/online-status";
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
import { ProfileImage } from "@/components/profile-image";
import { extractSelectedIds } from "@/helpers/groups";
import { extractGroupNameFromCrmSingle } from "@/helpers/crm";
import { unwrapCrmExternalEntity } from "@/helpers/crm-create-from-list";

export function GroupFormDrawer({
  open,
  onOpenChange,
  group,
  onSuccess,
  crmCreateBridge = null,
}: GroupFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedSupervisors, setSelectedSupervisors] = useState<number[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<number[]>([]);
  const [primaryColor, setPrimaryColor] = useState("#3b82f6");
  const [fileId, setFileId] = useState<number | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { online } = useOnlineStatus();
  const { data: createFieldsData } = useGroupFormFields();
  const isOfflineGroup = group && group.id < 0;
  // Only fetch detail when online (avoid GET /groups/:id in offline mode)
  const { data: detailData, isLoading: detailLoading } = useGroupDetail(
    open && group && !isOfflineGroup && online ? group.id : null,
  );

  const createMutation = useCreateGroup();
  const updateMutation = useUpdateGroup();
  const uploadMutation = useUploadFile();

  // When editing offline (any group) or offline-created group: load form from IndexedDB
  useEffect(() => {
    if (!open || !group) return;
    if (!isOfflineGroup && online) return;
    let revoked = false;
    getLocalGroup(group.id).then((local) => {
      if (!local || revoked) return;
      setName(local.name ?? "");
      setDescription(local.description ?? "");
      setPrimaryColor(local.primary_color ?? "#3b82f6");
      setSelectedSupervisors(local.supervisor_ids ?? []);
      setSelectedStaff(local.staff_ids ?? []);
      setFileId(local.file_id ?? null);
      if (local.file_id != null) {
        resolveLogoUrl(local.file_id, null).then((url) => {
          if (url && !revoked) setLogoPreview(url);
        });
      } else {
        setLogoPreview(null);
      }
    });
    return () => {
      revoked = true;
    };
  }, [open, group, isOfflineGroup, online]);

  // Options: when editing offline use cached form fields (no GET /groups/:id)
  const fieldsSource = group
    ? isOfflineGroup || !online
      ? createFieldsData?.data
      : detailData?.data
    : createFieldsData?.data;

  const supervisorOptions =
    fieldsSource?.find((f) => f.name === "supervisor")?.options || [];
  const staffOptions = fieldsSource?.find((f) => f.name === "staff")?.options || [];

  const hasInitializedRef = useRef(false);

  // Initialize form when data is ready; re-sync from detailData when it changes (e.g. after refetch with new image)
  useEffect(() => {
    if (!open) {
      hasInitializedRef.current = false;
      return;
    }

    if (group && detailData) {
      const fields = detailData.data;
      const nameField = fields.find((f) => f.name === "name");
      const descField = fields.find((f) => f.name === "description");
      const supField = fields.find((f) => f.name === "supervisor");
      const staffField = fields.find((f) => f.name === "staff");
      const colorField = fields.find((f) => f.name === "primary_color");
      const fileField = fields.find((f) => f.name === "file_id");
      const fileValue = fileField?.value as { id?: number; path?: string } | null;

      queueMicrotask(() => {
        setName((nameField?.value as string) || "");
        setDescription((descField?.value as string) || "");
        setSelectedSupervisors(extractSelectedIds(supField?.value));
        setSelectedStaff(extractSelectedIds(staffField?.value));
        setPrimaryColor((colorField?.value as string) || "#3b82f6");
        if (fileValue?.path) {
          setFileId(fileValue.id ?? null);
          setLogoPreview(fileValue.path);
        } else {
          setFileId(null);
          setLogoPreview(null);
        }
      });
      hasInitializedRef.current = true;
      return;
    }

    if (hasInitializedRef.current) return;

    if (group && isOfflineGroup) {
      queueMicrotask(() => {
        setName(group.name || "");
        setDescription(group.description || "");
        setSelectedSupervisors([]);
        setSelectedStaff([]);
        setPrimaryColor(group.primary_color || "#3b82f6");
        setFileId(null);
        setLogoPreview(null);
      });
      hasInitializedRef.current = true;
    } else if (!group && createFieldsData) {
      queueMicrotask(() => {
        if (crmCreateBridge?.single) {
          const s = unwrapCrmExternalEntity(
            crmCreateBridge.single as Record<string, unknown>,
          );
          setName(extractGroupNameFromCrmSingle(s));
          setDescription(String(s.description ?? s.desc ?? s.details ?? "").trim());
        } else {
          setName("");
          setDescription("");
        }
        setSelectedSupervisors([]);
        setSelectedStaff([]);
        setPrimaryColor("#3b82f6");
        setFileId(null);
        setLogoPreview(null);
      });
      hasInitializedRef.current = true;
    }
  }, [open, group, isOfflineGroup, detailData, createFieldsData, crmCreateBridge]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowed.includes(file.type)) {
      toast.error("File type should be jpg, jpeg, or png");
      return;
    }

    try {
      const res = await uploadMutation.mutateAsync(file);
      setFileId(res.data.id);
      if (res.data.id < 0 && res.data.path === "") {
        const url = await resolveLogoUrl(res.data.id, null);
        setLogoPreview(url ?? null);
      } else {
        setLogoPreview(res.data.path);
      }
    } catch {
      toast.error("Failed to upload file");
    }

    // Reset input so the same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleLogoRemove = () => {
    if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    setFileId(null);
    setLogoPreview(null);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Group name is required");
      return;
    }
    try {
      if (group) {
        await updateMutation.mutateAsync({
          id: group.id,
          name,
          description,
          primary_color: primaryColor,
          supervisor: selectedSupervisors,
          staff: selectedStaff,
          file_id: fileId,
        });
        toast.success("Group updated successfully");
      } else {
        const bridge = crmCreateBridge;
        const created = await createMutation.mutateAsync({
          name,
          description,
          supervisor: selectedSupervisors,
          staff: selectedStaff,
          primary_color: primaryColor,
          file_id: fileId,
        });
        if (bridge && created?.id) {
          try {
            await addCrmMapping(bridge.accountId, bridge.crmIdentifier, "groups", {
              internal_id: created.id,
              external_id: bridge.externalId,
            });
          } catch {
            toast.error(
              "Group saved but GMS mapping failed — add it under Account → GMS.",
            );
          }
        }
        toast.success("Group created successfully");
      }
      onSuccess();
    } catch {
      // Error toast is handled by the mutation hook
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isLoadingForm =
    group && (isOfflineGroup || !online)
      ? false
      : group
        ? detailLoading
        : !createFieldsData;

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>
            {group ? "Edit Group" : "Create Group"}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription>
            Fill in the details below.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoadingForm ? (
          <div className="flex items-center justify-center py-10">
            <div className="relative">
              <div className="h-8 w-8 rounded-full border-4 border-slate-100"></div>
              <div className="absolute inset-0 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            </div>
          </div>
        ) : (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 md:px-0">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Group Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter group name"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter group description"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm h-20 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <MultiSelectDropdown
              label="Supervisors"
              placeholder="Select supervisors..."
              options={supervisorOptions}
              selected={selectedSupervisors}
              onChange={setSelectedSupervisors}
            />

            <MultiSelectDropdown
              label="Staff"
              placeholder="Select staff..."
              options={staffOptions}
              selected={selectedStaff}
              onChange={setSelectedStaff}
            />

            {/* Primary Color */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">
                Primary Color
              </label>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-10 w-10 cursor-pointer rounded-lg border border-slate-200 p-0.5"
                  />
                </div>
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  placeholder="#3b82f6"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Logo Upload */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Logo</label>
              {logoPreview ? (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {logoPreview.startsWith("blob:") ? (
                    // eslint-disable-next-line @next/next/no-img-element -- blob URLs require img
                    <img
                      src={logoPreview}
                      alt="Group logo"
                      className="h-10 max-w-[120px] object-contain"
                    />
                  ) : (
                    <ProfileImage
                      src={logoPreview}
                      alt="Group logo"
                      className="h-10 max-w-[120px] object-contain"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleLogoRemove}
                    className="ml-auto rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                    title="Remove logo"
                  >
                    <XIcon className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadMutation.isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-600 disabled:opacity-50"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Click to upload logo (JPG, PNG)
                    </>
                  )}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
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
            {isSaving ? "Saving..." : group ? "Update" : "Create"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
