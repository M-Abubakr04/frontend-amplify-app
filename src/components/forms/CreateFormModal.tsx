"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { FormDetail, InputStatus, type CreateFormModalProps } from "@/types/form";

export type { CreateFormModalProps } from "@/types/form";
import { MultiSelectDropdown } from "../ui/multi-select-dropdown";
import { FormBuilder } from "./FormBuilder";
import { useCreateForm, useUpdateForm } from "@/hooks/use-forms";
import z from "zod";

const optionSchema = z.object({
  id: z.number().optional(),
  label: z.string(),
});

const inputStatusSchema = z.object({
  id: z.number().optional(),
  label: z.string(),
  type: z.string(),
  options: z.array(optionSchema).optional(),
  from: z.number().optional(),
  to: z.number().optional(),
  sort: z.number(),
  is_required: z.boolean().optional(),
});

const inputsArraySchema = z.array(inputStatusSchema).superRefine((inputs, ctx) => {
  let hasUsableInput = false;

  const labelRequiredTypes = [
    "section",
    "number",
    "survey",
    "short",
    "textarea",
    "radio",
    "checkbox",
    "question",
  ];

  inputs.forEach((input, index) => {
    const trimmedLabel = input.label?.trim();

    //  1. Label required for certain types
    if (labelRequiredTypes.includes(input.type) && !trimmedLabel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          input.type === "section"
            ? "Section title is required"
            : "Question labels are required",
        path: [index, "label"],
      });
    }

    //  2. Generic question type not selected
    if (input.type === "question") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Specify type for all questions",
        path: [index, "type"],
      });
    }

    //  3. Radio / Checkbox need 2 options
    if (input.type === "radio" || input.type === "checkbox") {
      if (!input.options || input.options.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least two options required for multiple choice",
          path: [index, "options"],
        });
      }
    }

    //  4. Number range validation
    if (input.type === "number" && input.from != null && input.to != null) {
      if (input.from >= input.to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "From must be less than To",
          path: [index, "from"],
        });
      }
    }

    //  5. Section flow rule
    if (input.type === "section") {
      const next = inputs[index + 1];

      if (!next) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Section must be followed by a field",
          path: [index, "type"],
        });
      } else if (next.type === "section") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Section cannot be followed by another section",
          path: [index, "type"],
        });
      }
    }

    //  6. Detect usable input types
    if (input.type !== "section") {
      hasUsableInput = true;
    }
  });

  //  7. At least one usable input required
  if (!hasUsableInput) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Add at least one question, paragraph, or e-signature",
      path: [],
    });
  }
});
const formSchema = z.object({
  name: z.string().min(1, "Form name is required").trim(),

  tab_name: z.string().min(1, "short name is required").trim(),

  description: z.string().optional(),

  access: z.enum(["myself", "share", "share_groups"]),

  pages: z.array(z.string()).min(1, "Select at least one page"),

  inputs: inputsArraySchema,
});
export default function CreateFormPage({
  mode,
  form,
  duplicateId,
}: CreateFormModalProps) {
  const router = useRouter();
  const createFormApi = useCreateForm();
  const updateFormApi = useUpdateForm();

  const handleCreateForm = async (data: any) => {
    await createFormApi.mutate(data, {
      onSuccess: () => {
        toast.success("Form created successfully");
        router.push("/forms");
      },
    });
  };
  const handleUpdateForm = async (formId: number, data: any) => {
    await updateFormApi.mutate(
      { formId, payload: data },
      {
        onSuccess: () => {
          toast.success("Form updated successfully");
          router.push("/forms");
        },
      },
    );
  };

  const [name, setName] = useState(
    duplicateId ? `${form?.name ?? ""} - duplicate` : (form?.name ?? ""),
  );
  const [tabName, setTabName] = useState(form?.tab_name ?? "");
  const [description, setDescription] = useState(form?.description ?? "");
  const [access, setAccess] = useState<"myself" | "share" | "share_groups">(
    form?.access ?? "myself",
  );
  const [selectedPageIds, setSelectedPageIds] = useState<number[]>([]);
  const [inputStatus, setInputStatus] = useState<InputStatus[]>(form?.inputs ?? []);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pageOptions = [
    { id: 1, label: "Create Profile", title: "create-profile" },
    { id: 2, label: "Profile Info", title: "profile-info" },
  ];

  useEffect(() => {
    if (form?.pages) {
      const ids = pageOptions
        .filter((opt) => form.pages.includes(opt.title))
        .map((opt) => opt.id);

      setSelectedPageIds(ids);
    }
  }, [form]);

  const handleSubmit = async () => {
    const pages = pageOptions
      .filter((opt) => selectedPageIds.includes(opt.id))
      .map((opt) => opt.title);

    const payload = {
      name,
      tab_name: tabName,
      description,
      access,
      pages,
      inputs: inputStatus,
      ignore_uniqueness: 0,
    };
    const result = formSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};

      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      result.error.issues
        .filter((issue) => issue.path[0] === "inputs") // only issues under inputs
        .forEach((issue) => {
          toast.error(issue.message);
        });
      setErrors(fieldErrors);
      return;
    }
    setIsSaving(true);
    try {
      if (form?.id && !duplicateId) {
        await handleUpdateForm(form.id, payload);
      } else {
        await handleCreateForm(payload);
      }
      // router.push('/forms')
    } catch {
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="">
      <div className="px-4 pt-8 md:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <Link
            href="/forms"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
            aria-label="Back to forms"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {mode === "edit" ? "Edit Form" : "Create Form"}
            </h1>
            <p className="text-xs text-slate-500">
              {mode === "edit"
                ? "Update the form details below."
                : "Create a new form using the drag and drop builder."}
            </p>
          </div>
        </div>
      </div>

      {/*  Form Content */}
      <div className="relative z-10 flex flex-1 flex-col px-4 py-8 md:px-8 lg:px-10">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col ">
          <div className="min-h-0 flex-1  p-4 sm:p-6 md:p-8">
            {/* Form Name */}
            <div className="space-y-1 grid grid-cols-1 gap-2 md:grid-cols-2 mb-6">
              <div className="">
                <label className="text-sm font-medium text-slate-700">Form Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter form name"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="text-sm text-red-600">{errors.name}</p>
              </div>

              {/* Short Name */}
              <div className="">
                <label className="text-sm font-medium text-slate-700">Short Name</label>
                <input
                  value={tabName}
                  onChange={(e) => setTabName(e.target.value)}
                  placeholder="Enter short name"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="text-sm text-red-600">{errors.tab_name}</p>
              </div>
            </div>
            {/* Description */}
            <div className="space-y-1 mb-6">
              <label className="text-sm font-medium text-slate-700">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter description"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm h-24 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Access */}
            <div className="space-y-1 grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
              <div className="">
                <label className="text-sm font-medium text-slate-700">Access</label>
                <select
                  value={access}
                  onChange={(e) =>
                    setAccess(e.target.value as "myself" | "share" | "share_groups")
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="myself">Myself</option>
                  <option value="share">Shared with All Users</option>
                  <option value="share_groups">Shared with Group</option>
                </select>
              </div>

              {/* Pages */}
              <div>
                <MultiSelectDropdown
                  label="Pages"
                  placeholder="Select pages..."
                  options={pageOptions}
                  selected={selectedPageIds}
                  onChange={setSelectedPageIds}
                  isForm
                />
                <p className="text-sm text-red-600">{errors.pages}</p>
              </div>
            </div>

            {/* Form Builder */}
            <FormBuilder inputStatus={inputStatus} setInputStatus={setInputStatus} />
            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => router.push("/forms")}
                disabled={
                  isSaving || createFormApi.isPending || updateFormApi.isPending
                }
                className="rounded-xl cursor-pointer border border-slate-300 px-4 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  isSaving || createFormApi.isPending || updateFormApi.isPending
                }
                className="rounded-xl cursor-pointer bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : mode === "edit" ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
