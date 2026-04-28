import { z } from "zod";

export const programFormSchema = z
  .object({
    title: z.string().min(2, "At least 2 characters").max(100, "Max 100 characters"),
    duration: z
      .number({
        required_error: "Required",
        invalid_type_error: "Enter a valid number",
      })
      .min(0, "Min 0")
      .max(999, "Max 999"),
    access: z.enum(["myself", "share", "share_groups"]),
    visibility: z.enum(["all", "limited_future_days"]),
    future_days_limit: z.number().min(0, "Min 0").max(999, "Max 999").nullable(),
    description: z
      .string()
      .min(5, "At least 5 characters")
      .max(300, "Max 300 characters"),
    primary_metric_ids: z.array(z.number()).min(1, "Select at least one metric"),
    workouts: z.array(z.number()).min(1, "Add at least one workout"),
  })
  .superRefine((data, ctx) => {
    if (data.visibility === "limited_future_days" && data.future_days_limit === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Required",
        path: ["future_days_limit"],
      });
    }
  });

export type ProgramFormValues = z.infer<typeof programFormSchema>;

export const PROGRAM_FORM_DEFAULT_VALUES: ProgramFormValues = {
  title: "",
  duration: undefined as unknown as number,
  access: "myself",
  visibility: "all",
  future_days_limit: null,
  description: "",
  primary_metric_ids: [],
  workouts: [],
};
