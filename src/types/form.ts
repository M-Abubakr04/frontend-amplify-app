export interface UseFormsParams {
  search?: string;
  page?: number;
  perPage?: number;
  sort?: string;
  sortBy?: string;
}

export interface Form {
  id: number;
  name: string;
  tab_name: string;
  page: string[];
  access: string;
  profiles_assigned: number;
  created_at: string;
  created_by: string;
}

export interface FormsResponse {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  forms: Form[];
}
export type InputType =
  | "number"
  | "survey"
  | "short"
  | "textarea"
  | "section"
  | "radio"
  | "checkbox"
  | "question"
  | "paragraph"
  | "signature";
export interface InputStatus {
  id?: number;
  label: string;
  status?: {
    touched: boolean;
    hasError: boolean;
    errorText: string;
  };
  type: InputType;
  options?: { id?: string; label: string }[]; // for survey/radio/checkbox if needed
  from?: number;
  to?: number;
  sort: number;
  is_required?: boolean;
}

export interface FormDetail {
  id: number;
  name: string;
  tab_name: string;
  description: string;
  access: "myself" | "share" | "share_groups";
  pages: string[];
  creator: {
    id: number;
    first_name: string;
    last_name: string;
  };
  inputs: InputStatus[];
}
export interface FormInputPayload {
  id?: number; // optional for update
  type: string;
  label: string;
  sort: number;
  is_required?: boolean;
}
export interface CreateFormPayload {
  name: string;
  tab_name: string;
  description: string;
  access: "myself" | "share";
  pages: string[];
  inputs: FormInputPayload[];
  ignore_uniqueness?: 0 | 1;
}

export interface CreateFormModalProps {
  mode: "create" | "edit";
  form?: FormDetail;
  duplicateId?: number | null;
}
