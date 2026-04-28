"use client";

import { toast } from "sonner";
import { Loader2, ShieldOff } from "lucide-react";

import {
  usePrivileges,
  useAddPrivilege,
  useRemovePrivilege,
} from "@/hooks/use-account-settings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  ACCOUNT_PRIVILEGE_OPTIONS,
  ACCOUNT_PRIVILEGE_ROLE_IDS,
  type AccountPrivilegeRoleId,
} from "@/types/account";
import { accountPrivilegeIsChecked } from "@/helpers/account-privileges";

export function UserPrivilegesTab() {
  const { data, isLoading } = usePrivileges();
  const addMutation = useAddPrivilege();
  const removeMutation = useRemovePrivilege();
  const isMobile = useIsMobile();

  const roles = data?.data ?? [];
  const isSaving = addMutation.isPending || removeMutation.isPending;

  const handleToggle = async (
    roleName: string,
    permissionId: string,
    isChecked: boolean,
  ) => {
    try {
      if (isChecked) {
        await removeMutation.mutateAsync({ role: roleName, permission: permissionId });
        toast.success("Privilege removed");
      } else {
        await addMutation.mutateAsync({ role: roleName, permission: permissionId });
        toast.success("Privilege added");
      }
    } catch {
      // Error toast from hook
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (roles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
        <div className="rounded-full bg-slate-100 p-4">
          <ShieldOff className="h-8 w-8 text-slate-400" />
        </div>
        <div className="max-w-50 space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            No privileges configured
          </p>
          <p className="text-xs text-slate-500">
            Privilege roles are not available for this account.
          </p>
        </div>
      </div>
    );
  }

  // Mobile: flat cards — no nested containers
  if (isMobile) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 pb-20">
        {ACCOUNT_PRIVILEGE_OPTIONS.map((priv) => (
          <div
            key={priv.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md"
          >
            <h3 className="mb-4 font-bold text-slate-900">{priv.title}</h3>
            <div className="flex items-center gap-6">
              {ACCOUNT_PRIVILEGE_ROLE_IDS.map((role) => {
                const checked = accountPrivilegeIsChecked(roles, role, priv.id);
                return (
                  <label key={role} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isSaving}
                      onChange={() => handleToggle(role, priv.id, checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Desktop: single rounded table
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="px-6 py-4 font-semibold text-slate-700">Privilege</th>
              {ACCOUNT_PRIVILEGE_ROLE_IDS.map((role: AccountPrivilegeRoleId) => (
                <th
                  key={role}
                  className="px-6 py-4 text-center font-semibold text-slate-700"
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ACCOUNT_PRIVILEGE_OPTIONS.map((priv) => (
              <tr key={priv.id} className="transition-colors hover:bg-slate-50/50">
                <td className="px-6 py-4 font-medium text-slate-800">{priv.title}</td>
                {ACCOUNT_PRIVILEGE_ROLE_IDS.map((role) => {
                  const checked = accountPrivilegeIsChecked(roles, role, priv.id);
                  return (
                    <td key={role} className="px-6 py-4 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isSaving}
                        onChange={() => handleToggle(role, priv.id, checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
