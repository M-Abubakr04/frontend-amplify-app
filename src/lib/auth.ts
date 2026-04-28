import type { LoginResponse } from "@/types/auth";
import { apiClient } from "./api-client";

export type { LoginResponse };

export async function login({
  email,
  password,
  recaptchaToken,
}: {
  email: string;
  password: string;
  recaptchaToken?: string | null;
}): Promise<LoginResponse> {
  const body: Record<string, unknown> = {
    email,
    password,
  };

  if (recaptchaToken) {
    body.recaptcha = recaptchaToken;
    body.recaptcha_action = "login";
  }

  const response = await apiClient.post<{
    data?: { accessToken?: string; verifyToken?: string };
    accessToken?: string;
    verifyToken?: string;
  }>("/login", body);

  const token = response.data?.data?.accessToken ?? response.data?.accessToken ?? "";
  const verifyToken =
    response.data?.data?.verifyToken ?? response.data?.verifyToken ?? "";

  if (!token) {
    throw new Error("Login response did not include an access token.");
  }

  return { accessToken: token, verifyToken };
}

export async function forgotPassword({
  email,
  recaptchaToken,
}: {
  email: string;
  recaptchaToken?: string | null;
}): Promise<void> {
  const body: Record<string, unknown> = { email };
  if (recaptchaToken) {
    body.recaptcha = recaptchaToken;
    body.recaptcha_action = "reset";
  }
  await apiClient.post("/reset-password-request", body);
}
