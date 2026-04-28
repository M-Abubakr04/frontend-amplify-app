import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(32, "Password must be at most 32 characters")
  .regex(/[a-z]/, "Must contain a lowercase letter")
  .regex(/[A-Z]/, "Must contain an uppercase letter")
  .regex(/[0-9]/, "Must contain a number")
  .regex(/[\W_]/, "Must contain a special character");

export const userInfoFormSchema = z
  .object({
    first_name: z
      .string()
      .min(2, "At least 2 characters")
      .max(15, "At most 15 characters")
      .regex(/^[A-Za-z0-9]+$/, "Letters and numbers only"),
    last_name: z
      .string()
      .min(2, "At least 2 characters")
      .max(15, "At most 15 characters")
      .regex(/^[A-Za-z0-9]+$/, "Letters and numbers only"),
    email: z.string().email("Invalid email address"),
    password: z.union([z.literal(""), passwordSchema]),
    password_check: z.string(),
  })
  .refine((data) => !data.password || data.password === data.password_check, {
    message: "Passwords must match",
    path: ["password_check"],
  });

export type UserInfoFormValues = z.infer<typeof userInfoFormSchema>;

export const businessInfoFormSchema = z.object({
  company_name: z
    .string()
    .max(50, "At most 50 characters")
    .refine((v) => !v || v.length >= 2, { message: "At least 2 characters" }),
  phone: z
    .string()
    .refine((v) => !v || (v.length >= 7 && v.length <= 19 && /^[0-9 ()+-]+$/.test(v)), {
      message: "Enter a valid phone number (7–19 characters)",
    }),
  addressLine: z
    .string()
    .max(120, "At most 120 characters")
    .refine((v) => !v || v.length >= 2, { message: "At least 2 characters" }),
  city: z
    .string()
    .max(50, "At most 50 characters")
    .refine((v) => !v || v.length >= 2, { message: "At least 2 characters" }),
  state: z
    .string()
    .max(50, "At most 50 characters")
    .refine((v) => !v || v.length >= 2, { message: "At least 2 characters" }),
  postCode: z
    .string()
    .max(5, "At most 5 digits")
    .refine((v) => !v || /^[0-9]*$/.test(v), { message: "Digits only" }),
  website: z
    .string()
    .max(253, "At most 253 characters")
    .refine(
      (v) =>
        !v ||
        (v.length >= 2 &&
          (v.startsWith("https://") ||
            v.startsWith("http://") ||
            v.startsWith("www."))),
      { message: "Must start with https://, http://, or www." },
    ),
});

export type BusinessInfoFormValues = z.infer<typeof businessInfoFormSchema>;
