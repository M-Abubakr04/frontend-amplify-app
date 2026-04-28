"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  useTestingFormFields,
  useTestingDetail,
  useAddTesting,
  useUpdateTesting,
} from "@/hooks/use-metrics";
import type { TestingFormField, MetricFormModalProps } from "@/types/metrics";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { todayStr, apiDateToInput, inputDateToApi } from "@/lib/date-utils";
import { TestingFields } from "@/components/metrics/testing-fields";

export function MetricFormModal({
  open,
  onOpenChange,
  profileId,
  metric,
  category,
  label,
  editingId,
  onSuccess,
}: MetricFormModalProps) {
  const isEdit = editingId != null;
  const [date, setDate] = useState(todayStr());
  const [fieldData, setFieldData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: createFields, isLoading: createLoading } = useTestingFormFields(
    profileId,
    metric,
    open && !isEdit,
  );
  const { data: editDetail, isLoading: editLoading } = useTestingDetail(
    profileId,
    editingId,
    metric,
    open && isEdit,
  );

  const fields: TestingFormField[] = isEdit
    ? (editDetail?.testing ?? [])
    : (createFields ?? []);
  const isLoading = isEdit ? editLoading : createLoading;

  const addMutation = useAddTesting(profileId);
  const updateMutation = useUpdateTesting(profileId);
  const isPending = addMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFieldData({});
      setErrors({});
      setDate(todayStr());
      return;
    }
    if (isEdit && editDetail?.testing && editDetail.testing.length > 0) {
      const init: Record<string, string> = {};
      editDetail.testing.forEach((f) => {
        if (f.name === "testDate" && f.value) {
          const d = new Date(String(f.value));
          if (!isNaN(d.getTime())) {
            const mm = String(d.getMonth() + 1).padStart(2, "0");
            const dd = String(d.getDate()).padStart(2, "0");

            setDate(`${mm}/${dd}/${d.getFullYear()}`);
          }
          return;
        }
        if (f.name === "id") return;
        if (f.groups) {
          f.groups.forEach((grp) => {
            const grpFields = Array.isArray(grp.fields)
              ? grp.fields
              : Object.values(grp.fields);
            grpFields.forEach((gf) => {
              init[gf.name] = gf.value === 1 ? "1" : "0";
            });
          });
          return;
        }
        init[f.name] = f.value != null ? String(f.value) : "";
      });

      setFieldData(init);
    } else if (!isEdit && createFields) {
      const init: Record<string, string> = {};
      createFields.forEach((f) => {
        if (f.groups) {
          f.groups.forEach((grp) => {
            const grpFields = Array.isArray(grp.fields)
              ? grp.fields
              : Object.values(grp.fields);
            grpFields.forEach((gf) => {
              init[gf.name] = "0";
            });
          });
        } else if (f.type === "checkbox") {
          init[f.name] = "0";
        }
      });

      setFieldData(init);
    }
  }, [open, isEdit, editDetail, createFields]);

  const handleChange = (key: string, val: string) => {
    setFieldData((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const submit = () => {
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      if (!f.name || f.name === "testDate" || f.name === "id") return;
      if (f.type === "checkbox" || f.groups || f.fields) return;
      if (!fieldData[f.name]) errs[f.name] = "Field is required";
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!category) return;

    let categoryData: Record<string, unknown> = { ...fieldData };
    if (
      fieldData.plank_time &&
      typeof fieldData.plank_time === "string" &&
      fieldData.plank_time.includes(":")
    ) {
      categoryData = { plank_time: fieldData.plank_time };
    }

    const payload: Record<string, unknown> = {
      testDate: date,
      [category]: categoryData,
    };

    if (isEdit && editingId != null) {
      updateMutation.mutate(
        { testingId: editingId, payload },
        {
          onSuccess: () => {
            onOpenChange(false);
            onSuccess();
          },
        },
      );
    } else {
      addMutation.mutate(payload, {
        onSuccess: () => {
          onOpenChange(false);
          onSuccess();
        },
      });
    }
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent className="md:max-w-lg">
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>
            {isEdit ? "Update" : "Add"} {label}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription>
            {isEdit
              ? "Update the existing metric entry."
              : "Record a new metric entry."}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto px-4 md:px-0">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Test Date</label>
                <input
                  type="date"
                  value={apiDateToInput(date)}
                  onChange={(e) => setDate(inputDateToApi(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <TestingFields
                fields={fields}
                data={fieldData}
                onChange={handleChange}
                errors={errors}
              />
            </div>
          </div>
        )}

        <ResponsiveModalFooter className="flex-row gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 md:flex-none md:px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isPending || isLoading}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 md:flex-none md:px-4"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
