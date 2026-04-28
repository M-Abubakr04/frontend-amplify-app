"use client";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { z } from "zod";

import { useSetUserPhoto, useUser } from "@/hooks/use-user";
import { useUpdateUserInfo } from "@/hooks/use-account-settings";
import { ProfileImage } from "../profile-image";
import { useUploadProfilePhoto } from "@/hooks/use-profiles-list";
import { useQueryClient } from "@tanstack/react-query";
import { userInfoFormSchema, UserInfoFormValues } from "@/lib/account-forms";
import { profileDisplayInitials } from "@/helpers/profile-display";
import { useOnlineStatus } from "@/lib/online-status";

export function UserInfoForm() {
  const { data: userData, isLoading } = useUser();
  const updateMutation = useUpdateUserInfo();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const uploadPhoto = useUploadProfilePhoto();
  const setProfilePhoto = useSetUserPhoto();
  const profileId = userData?.data.id;
  const queryClient = useQueryClient();
  const { pic, setPic } = useOnlineStatus();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UserInfoFormValues>({
    resolver: zodResolver(userInfoFormSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      password_check: "",
    },
  });

  useEffect(() => {
    if (userData?.data) {
      const user = userData.data;
      reset({
        first_name: user.firstName ?? "",
        last_name: user.lastName ?? "",
        email: user.email ?? "",
        password: "",
        password_check: "",
      });
    }
  }, [userData, reset]);

  const passwordValue = watch("password");

  const onSubmit = async (values: UserInfoFormValues) => {
    try {
      const payload: {
        first_name: string;
        last_name: string;
        email: string;
        password?: string;
        password_check?: string;
      } = {
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
      };
      if (values.password) {
        payload.password = values.password;
        payload.password_check = values.password_check;
      }
      await updateMutation.mutateAsync(payload);
      reset({ ...values, password: "", password_check: "" });
      toast.success("User info updated successfully");
    } catch {
      // Error toast handled by hook
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">First name</label>
              <input
                {...register("first_name")}
                placeholder="First name"
                maxLength={15}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              {errors.first_name && (
                <p className="text-xs text-red-500">{errors.first_name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Last name</label>
              <input
                {...register("last_name")}
                placeholder="Last name"
                maxLength={15}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              {errors.last_name && (
                <p className="text-xs text-red-500">{errors.last_name.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Email</label>
            <input
              {...register("email")}
              type="email"
              placeholder="you@example.com"
              maxLength={40}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            {errors.email && (
              <p className="text-xs text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Change password — leave blank to keep current
            </p>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">New password</label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars, upper, lower, number, special"
                  maxLength={32}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">
                Confirm new password
              </label>
              <div className="relative">
                <input
                  {...register("password_check")}
                  type={showConfirm ? "text" : "password"}
                  placeholder="Repeat new password"
                  maxLength={32}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password_check && passwordValue && (
                <p className="text-xs text-red-500">{errors.password_check.message}</p>
              )}
            </div>
          </div>
        </div>
        {/* RIGHT — PROFILE PHOTO */}
        <div className="flex flex-col items-center justify-start gap-3 rounded-2xl p-6">
          <label className="text-sm font-medium text-slate-700">Profile Photo</label>

          <div className="h-36 w-36 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100">
            <ProfileImage
              src={`${userData?.data.pic}?r=${pic}`}
              alt=""
              fill
              className="object-cover"
              fallback={
                <span className="flex h-full w-full items-center justify-center text-sm font-medium text-slate-600">
                  {profileDisplayInitials(
                    userData?.data.firstName,
                    userData?.data.lastName,
                  )}
                </span>
              }
            />
          </div>

          <input
            ref={profilePhotoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file || !profileId) return;
              try {
                const data = await uploadPhoto.mutateAsync(file);
                await setProfilePhoto.mutateAsync({ profileId, fileId: data.id });
                queryClient.invalidateQueries({
                  queryKey: ["user"],
                });
                setPic((prevPic) => prevPic + 1);
                toast.success("Profile photo updated.");
              } catch {
                toast.error("Failed to update profile photo.");
              }
            }}
          />

          <button
            type="button"
            onClick={() => profilePhotoInputRef.current?.click()}
            disabled={uploadPhoto.isPending || setProfilePhoto.isPending}
            className="w-full max-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {uploadPhoto.isPending || setProfilePhoto.isPending ? (
              <span className="inline-flex items-center justify-center gap-1">
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating…
              </span>
            ) : (
              "Change photo"
            )}
          </button>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting || updateMutation.isPending}
          className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
