export interface LocalEntity {
  id?: number;
  remoteId?: string | null;
  type: string;
  payload: unknown;
  updatedAt: string;
  deleted?: boolean;
}

export interface PendingMutation {
  id?: number;
  entityType: string;
  entityLocalId?: number;
  operation: "create" | "update" | "delete";
  payload: unknown;
  createdAt: string;
  endpoint?: string;
}

export interface ApiCacheEntry {
  key: string;
  url: string;
  data: unknown;
  cachedAt: string;
}

export interface FormOptionEntry {
  key: string;
  data: unknown;
  cachedAt: string;
}

export interface LocalGroup {
  id: number;
  name: string;
  description: string | null;
  primary_color: string | null;
  supervisor: string[];
  total_staff: number;
  total_profiles: number;
  supervisor_ids?: number[];
  staff_ids?: number[];
  file_id?: number | null;
  _pendingCreate?: boolean;
  _pendingUpdate?: boolean;
  _pendingDelete?: boolean;
}

export interface LocalUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  type?: string;
  name?: string;
  picture?: string | null;
  last_login?: string | null;
  groups?: number[];
  _pendingCreate?: boolean;
  _pendingUpdate?: boolean;
  _pendingDelete?: boolean;
}

export interface OfflineFile {
  localId?: number;
  fileName: string;
  mimeType: string;
  blob: Blob;
  createdAt: string;
}
