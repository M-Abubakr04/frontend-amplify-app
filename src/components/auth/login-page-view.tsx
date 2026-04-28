"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Sparkles, Users } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { extractErrorMessage } from "@/hooks/api-hook";
import { useForgotPasswordMutation, useLoginMutation } from "@/hooks/use-auth";
import { useOnlineStatus } from "@/lib/online-status";
import { isAuthenticated } from "@/lib/api-client";
import { LoginFooter } from "@/components/login-footer";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { forgotSchema, loginSchema, type LoginFormValues } from "@/types/auth";
import {
  getRememberedLoginEmailFromDocument,
  subscribeRecaptchaBadgeHide,
} from "@/helpers/auth";

export function LoginPageView() {
  const router = useRouter();
  const { online } = useOnlineStatus();
  const isOnlineDisplay =
    typeof window !== "undefined" ? window.navigator.onLine : online;

  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState<string | null>(null);

  const {
    register,
    handleSubmit: rhfHandleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (isAuthenticated()) {
      router.replace("/profile-list");
      return;
    }
  }, [router]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = "TrainerMetrics - Log In";
    const email = getRememberedLoginEmailFromDocument();
    if (email) setValue("email", email);
  }, [setValue]);

  const loginMutation = useLoginMutation({
    onSuccess: () => router.push("/profile-list"),
    onError: (error: Error) => {
      const message =
        extractErrorMessage(error) ??
        error.message ??
        "Unable to log in. Please try again.";
      setStatus(message);
    },
  });
  const forgotMutation = useForgotPasswordMutation({
    onSuccess: () => {
      setDrawerOpen(false);
      setForgotEmail("");
      setForgotError(null);
      toast.success("Password reset link sent", {
        description: "Please check your mailbox.",
      });
    },
    onError: (error: Error) => {
      const apiMessage = extractErrorMessage(error);
      setForgotError(
        apiMessage ??
          `Sorry, the requested ${forgotEmail.trim() || "email"} is not found. Please double-check.`,
      );
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    if (!isOnlineDisplay) {
      toast.error("No Internet", {
        description: "Please check your connection and try again.",
      });
      return;
    }
    setStatus(null);
    loginMutation.mutate({
      email: values.email.trim(),
      password: values.password,
      remember,
    });
  };

  const handleForgotSubmit = () => {
    const e = forgotEmail.trim();
    const parsed = forgotSchema.safeParse({ email: e });
    if (!parsed.success) {
      setForgotError(
        parsed.error.issues[0]?.message ?? "Please enter a valid email address.",
      );
      return;
    }
    setForgotError(null);
    forgotMutation.mutate({ email: parsed.data.email });
  };

  const handleDrawerChange = (open: boolean) => {
    setDrawerOpen(open);
    if (open) {
      setForgotEmail(getValues("email"));
      setForgotError(null);
    }
  };

  const recaptchaKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  useEffect(() => subscribeRecaptchaBadgeHide(), []);

  return (
    <>
      {recaptchaKey && (
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${recaptchaKey}`}
          strategy="afterInteractive"
        />
      )}
      <div className="relative flex min-h-screen flex-col bg-[#f3f5fb] md:min-h-screen md:bg-slate-50 md:bg-gradient-to-br md:from-slate-50 md:via-white md:to-slate-100">
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.03)_1px,transparent_1px)] bg-[size:32px_32px]"
          aria-hidden
        />

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-4 pb-10 pt-8 md:flex-row md:items-center md:justify-between md:gap-16 md:px-8">
          <section className="hidden max-w-sm flex-1 md:block">
            <div className="relative h-10 w-48">
              <Image
                src="/logo.svg"
                alt="TrainerMetrics"
                fill
                priority
                className="object-contain object-left"
              />
            </div>
            <div className="mt-8 space-y-4">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                Standardize your{" "}
                <span className="text-[#ff722c]">training workflows</span>.
              </h1>
              <p className="text-sm leading-relaxed text-slate-500">
                Give trainers a single place for assessments, programming, and progress
                updates—optimized for mobile and offline use.
              </p>
            </div>

            <div className="mt-8 grid gap-3 text-sm text-slate-700">
              <div className="flex items-start gap-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-slate-100">
                <div className="mt-0.5 rounded-full bg-[#ffefe4] p-2 text-[#ff722c]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Consistent assessments</p>
                  <p className="text-xs text-slate-500">
                    Capture and track fitness metrics the same way across every user and
                    location.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-slate-100">
                <div className="mt-0.5 rounded-full bg-[#e5f0ff] p-2 text-[#3669ff]">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Profile-ready experiences</p>
                  <p className="text-xs text-slate-500">
                    Show progress, renew profiles, and keep sessions running—even when
                    you&apos;re offline.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="w-full max-w-md flex-1 px-5 py-8 md:flex-none md:rounded-3xl md:border md:border-slate-100 md:bg-white/95 md:px-8 md:py-10 md:shadow-[0_22px_45px_rgba(15,23,42,0.16)] md:backdrop-blur">
            <div className="relative mb-8 flex flex-col items-center md:mb-8 md:items-start">
              <div className="relative h-9 w-44 md:h-10 md:w-48">
                <Image
                  src="/logo.svg"
                  alt="TrainerMetrics"
                  fill
                  priority
                  className="object-contain"
                />
              </div>
              <span
                suppressHydrationWarning
                className={`mt-3 rounded-full px-3 py-1 text-xs font-medium md:mt-4 ${
                  isOnlineDisplay
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {isOnlineDisplay ? "Online" : "Offline"}
              </span>
            </div>

            {status && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {status}
              </div>
            )}

            <form className="space-y-4" onSubmit={rhfHandleSubmit(onSubmit)} noValidate>
              <div className="space-y-1">
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="login-email"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="Email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-[#3669ff] focus:bg-white focus:ring-2 focus:ring-[#3669ff]/20"
                  autoComplete="email"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="login-password"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-12 text-base outline-none transition focus:border-[#3669ff] focus:bg-white focus:ring-2 focus:ring-[#3669ff]/20"
                    autoComplete="current-password"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#3669ff] focus:ring-[#3669ff]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  className="text-sm font-medium text-[#3669ff] hover:underline"
                  onClick={() => {
                    setDrawerOpen(true);
                    setForgotEmail(getValues("email"));
                    setForgotError(null);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="mt-2 w-full rounded-xl bg-[#3669ff] py-3.5 text-base font-semibold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#2753d4] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loginMutation.isPending ? "Signing in…" : "Continue"}
              </button>
            </form>
          </section>
        </main>
        <LoginFooter />
      </div>

      <ResponsiveModal open={drawerOpen} onOpenChange={handleDrawerChange}>
        <ResponsiveModalContent>
          <ResponsiveModalHeader>
            <ResponsiveModalTitle>Reset Password</ResponsiveModalTitle>
            <ResponsiveModalDescription>
              Please enter your email.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>

          <div className="px-4 pb-4 pt-1 md:px-0 md:pb-0 md:pt-0">
            {forgotError && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                <span className="mt-0.5 text-red-500">⚠</span>
                <span>{forgotError}</span>
              </div>
            )}
            <div className="space-y-1">
              <label
                className="text-sm font-medium text-slate-700"
                htmlFor="forgot-email"
              >
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder="Email"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-[#3669ff] focus:bg-white focus:ring-2 focus:ring-[#3669ff]/20"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
          </div>

          <ResponsiveModalFooter className="flex-row gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="hidden rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 md:inline-flex"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleForgotSubmit}
              disabled={forgotMutation.isPending}
              className="w-full rounded-xl bg-[#3669ff] py-3.5 text-base font-semibold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#2753d4] disabled:cursor-not-allowed disabled:opacity-70 md:w-auto md:px-4 md:py-2 md:text-sm md:normal-case md:tracking-normal"
            >
              {forgotMutation.isPending ? "Sending…" : "Continue"}
            </button>
          </ResponsiveModalFooter>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </>
  );
}
