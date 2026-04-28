import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email is invalid."),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export interface LoginResponse {
  accessToken: string;
  verifyToken: string;
}

export interface LoginVariables {
  email: string;
  password: string;
  remember: boolean;
}

export interface ForgotPasswordVariables {
  email: string;
}
