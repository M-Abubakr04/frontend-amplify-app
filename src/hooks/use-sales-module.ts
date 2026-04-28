"use client";

import { useMemo } from "react";
import { useAccountId } from "./use-account";
import { useCrmList } from "./use-crm";

/** True when any connected CRM has the sales pipeline add-on enabled for the account. */
export function useSalesModuleEnabled() {
  const accountId = useAccountId();
  const { data, isLoading, isError } = useCrmList(accountId);

  const enabled = useMemo(
    () => (data?.list ?? []).some((c) => c.is_sales_module_enabled === true),
    [data?.list],
  );

  return { enabled, isLoading, isError };
}
