export interface ApiClientOptions {
  baseURL: string;
}

export type AxiosError = {
  response?: {
    data?: {
      result?: { response?: { message?: string }; message?: string };
      message?: string;
      error?: string;
    };
    status?: number;
  };
  message?: string;
};

export interface UseApiFetchConfig<
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- T used by callers for inference
  T = unknown,
> {
  key: string | string[];
  url: string;
  method?: "GET";
  params?: Record<string, unknown>;
  enabled?: boolean;
}

export interface UseApiMutationConfig<T, TVariables> {
  url: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  invalidateKeys?: string | string[] | ((variables: TVariables) => string[]);
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  dynamicUrl?: (variables: TVariables) => string;
  transformData?: (variables: TVariables) => unknown;
  /** When set, used instead of the default request (e.g. for recaptcha or custom body). */
  mutationFn?: (variables: TVariables) => Promise<T>;
}
