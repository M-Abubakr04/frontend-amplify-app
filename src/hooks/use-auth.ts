"use client";

import { useRouter } from "next/navigation";

import type {
  ForgotPasswordVariables,
  LoginResponse,
  LoginVariables,
} from "@/types/auth";
import { apiClient } from "@/lib/api-client";
import { ensureDbOpen } from "@/lib/db";
import { getRecaptchaToken } from "@/lib/recaptcha";

import { useApiMutation } from "./api-hook";

export type { LoginResponse, LoginVariables };

export function useLoginMutation(options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) {
  const router = useRouter();

  return useApiMutation<LoginResponse, LoginVariables>(
    {
      url: "/login",
      method: "POST",
      showSuccessToast: false,
      showErrorToast: false,
      mutationFn: async (variables) => {
        const recaptchaToken = await getRecaptchaToken("login");
        const body: Record<string, unknown> = {
          email: variables.email.trim(),
          password: variables.password,
        };
        if (recaptchaToken) {
          body.recaptcha = recaptchaToken;
          body.recaptcha_action = "login";
        }
        const response = await apiClient.post<{
          data?: { accessToken?: string; verifyToken?: string; roles?: string };
          accessToken?: string;
          verifyToken?: string;
          roles?: string;
        }>("/login", body);
        const token =
          response.data?.data?.accessToken ?? response.data?.accessToken ?? "";
        const verifyToken =
          response.data?.data?.verifyToken ?? response.data?.verifyToken ?? "";
        const roles = response.data?.data?.roles ?? "";
        if (!token) {
          throw new Error("Login response did not include an access token.");
        }
        return { accessToken: token, verifyToken, roles };
      },
    },
    {
      onSuccess: async (data, variables) => {
        if (variables.remember && typeof document !== "undefined") {
          const expiry = new Date();
          expiry.setTime(expiry.getTime() + 2 * 24 * 60 * 60 * 1000);
          document.cookie = `tm_email=${encodeURIComponent(
            variables.email.trim(),
          )}; expires=${expiry.toUTCString()}; path=/`;
        }
        if (typeof window !== "undefined") {
          window.localStorage.setItem("tm_accessToken", data.accessToken);
          if (data.verifyToken) {
            window.localStorage.setItem("tm_refreshToken", data.verifyToken);
          }
        }
        await ensureDbOpen();
        if (options?.onSuccess) {
          options.onSuccess();
        } else {
          router.push("/profile-list");
        }
      },
      onError: options?.onError,
    },
  );
}

export type { ForgotPasswordVariables };

export function useForgotPasswordMutation(
  options: {
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  } = {},
) {
  return useApiMutation<unknown, ForgotPasswordVariables>(
    {
      url: "/reset-password-request",
      method: "POST",
      showSuccessToast: false,
      showErrorToast: false,
      mutationFn: async (variables) => {
        const recaptchaToken = await getRecaptchaToken("reset");
        const body: Record<string, unknown> = {
          email: variables.email.trim(),
        };
        if (recaptchaToken) {
          body.recaptcha = recaptchaToken;
          body.recaptcha_action = "reset";
        }
        await apiClient.post("/reset-password-request", body);
        return {};
      },
    },
    {
      onSuccess: options?.onSuccess,
      onError: options?.onError,
    },
  );
}
