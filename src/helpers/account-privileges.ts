import type { PrivilegeRole } from "@/types/account";

export function accountPrivilegeIsChecked(
  roles: PrivilegeRole[],
  roleName: string,
  permissionId: string,
): boolean {
  const role = roles.find((r) => r.name === roleName);
  const perm = role?.permissions?.find((p) => p.name === permissionId);
  if (!perm) return false;
  return !!perm[roleName as keyof typeof perm];
}
