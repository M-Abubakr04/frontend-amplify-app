import type { CrmCreateBridgeContext } from "@/types/crm";

export interface Group {
  id: number;
  name: string;
  description: string | null;
  primary_color?: string | null;
  supervisor: string[];
  total_staff: number;
  total_profiles: number;
  _pending?: boolean;
}

export interface GroupListResponse {
  success: boolean;
  data: Group[];
}

export interface CreateGroupPayload {
  name: string;
  description: string;
  supervisor: number[];
  staff: number[];
  primary_color?: string;
  file_id?: number | null;
}

export interface UpdateGroupPayload extends CreateGroupPayload {
  id: number;
  primary_color: string;
}

export interface DeleteGroupsPayload {
  groups: number[];
}

export interface UploadFileResponse {
  data: {
    id: number;
    file_name: string;
    extension: string;
    path: string;
    thumbnail_path: string;
  };
}

export interface GroupFormFieldOption {
  id: number;
  title: string;
}

export interface GroupFormField {
  name: string;
  title: string;
  options?: GroupFormFieldOption[];
}

export interface GroupFormFieldsResponse {
  success: boolean;
  data: GroupFormField[];
}

export interface GroupDetailField {
  name: string;
  title?: string;
  value?: unknown;
  options?: GroupFormFieldOption[];
}

export interface GroupDetailResponse {
  success: boolean;
  data: GroupDetailField[];
}

export interface GroupFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: Group | null;
  onSuccess: () => void;
  /** When creating from CRM list: prefill from `single` and POST mapping after successful create */
  crmCreateBridge?: CrmCreateBridgeContext | null;
}
