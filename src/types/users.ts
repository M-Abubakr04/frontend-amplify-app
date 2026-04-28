import type { CrmCreateBridgeContext } from "@/types/crm";

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  /** From v2 list API */
  role: string;
  /** Alias for role (create/update API uses "type") */
  type?: string;
  name?: string;
  picture?: string | null;
  last_login?: string | null;
  groups?: number[];
  /** True when created/updated offline, pending sync */
  _pending?: boolean;
}

/** Raw v2/users API response */
export interface UserListApiResponse {
  list: User[];
  pagination: unknown;
}

export interface UserListResponse {
  success?: boolean;
  data: User[];
}

export interface UserFormFieldsResponse {
  success?: boolean;
  data: {
    name: string;
    options?: { id: number; title: string }[];
  }[];
}

export interface CreateUserPayload {
  email: string;
  first_name: string;
  last_name: string;
  type: string;
  groups: number[];
}

export interface UpdateUserPayload {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  type: string;
  groups?: number[];
}

export interface DeleteUsersPayload {
  users: number[];
}

/** GET /api/users/:id response – array of field descriptors */
export interface UserDetailField {
  name: string;
  title?: string;
  value: unknown;
  options?: { name: string; title: string }[];
}

export interface UserDetailResponse {
  success?: boolean;
  data: UserDetailField[];
}

export type UserRoleTab = "all" | "admin" | "supervisor" | "staff";

export const USERS_INDEX_ROLE_TABS: { id: UserRoleTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "admin", label: "Admin" },
  { id: "supervisor", label: "Supervisors" },
  { id: "staff", label: "Staff" },
];

export interface UserFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSuccess: () => void;
  /** When creating from CRM list: prefill from `single` and POST mapping after successful create */
  crmCreateBridge?: CrmCreateBridgeContext | null;
}
