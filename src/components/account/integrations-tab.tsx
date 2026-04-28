"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  useAccountIntegrations,
  useUpdateIntegration,
} from "@/hooks/use-account-settings";
import type { IntegrationValuesMap } from "@/types/account";

export function IntegrationsTab() {
  const { data, isLoading, refetch } = useAccountIntegrations();
  const updateMutation = useUpdateIntegration();

  // Base values derived from server data
  const baseValues = useMemo<IntegrationValuesMap>(() => {
    const map: IntegrationValuesMap = {};
    data?.data?.forEach((integration) => {
      map[integration.name] = {};
      (integration.inputs ?? []).forEach((input) => {
        map[integration.name][input.name] = input.value;
      });
    });
    return map;
  }, [data]);

  // Local overrides from user edits (merged on top of base)
  const [overrides, setOverrides] = useState<IntegrationValuesMap>({});

  const values = useMemo<IntegrationValuesMap>(() => {
    const merged: IntegrationValuesMap = { ...baseValues };
    Object.entries(overrides).forEach(([k, v]) => {
      merged[k] = { ...merged[k], ...v };
    });
    return merged;
  }, [baseValues, overrides]);

  const handleChange = (
    integrationName: string,
    fieldName: string,
    newValue: string | number,
    submitNow: boolean,
  ) => {
    setOverrides((prev) => ({
      ...prev,
      [integrationName]: {
        ...prev[integrationName],
        [fieldName]: newValue,
      },
    }));
    if (submitNow) {
      const next = {
        ...values,
        [integrationName]: {
          ...values[integrationName],
          [fieldName]: newValue,
        },
      };
      submit(next, integrationName);
    }
  };

  const submit = async (payload: IntegrationValuesMap, integrationName: string) => {
    try {
      await updateMutation.mutateAsync(payload);
      toast.success("Integration updated");
      refetch();
    } catch {
      // Revert the failed integration field
      setOverrides((prev) => ({
        ...prev,
        [integrationName]: {
          ...prev[integrationName],
          enabled: 0,
        },
      }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!data?.data?.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-400">
        No integrations available.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[...data.data]
        .sort((a, b) => {
          const order = ["inbody", "evolt", "styku"];
          return order.indexOf(a.name) - order.indexOf(b.name);
        })
        .map((integration) => (
          <div
            key={integration.name}
            className="rounded-xl border border-slate-200 bg-slate-50/50 p-5"
          >
            <h3 className="mb-4 text-sm font-semibold text-slate-900">
              {integration.title}
            </h3>
            <div className="space-y-3">
              {(integration.inputs ?? []).map((input) => {
                const currentVal = values[integration.name]?.[input.name];

                if (input.type === "checkbox") {
                  const checked = currentVal == 1;
                  return (
                    <label
                      key={input.name}
                      className="flex cursor-pointer items-center gap-2.5"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          handleChange(
                            integration.name,
                            input.name,
                            checked ? 0 : 1,
                            true,
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">{input.title}</span>
                    </label>
                  );
                }

                if (input.type === "select" && input.values) {
                  return (
                    <div key={input.name} className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">
                        {input.title}
                      </label>
                      <select
                        value={String(currentVal ?? "")}
                        onChange={(e) =>
                          handleChange(
                            integration.name,
                            input.name,
                            e.target.value,
                            true,
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      >
                        {input.values.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                // text
                return (
                  <div key={input.name} className="space-y-1">
                    <label className="text-xs font-medium text-slate-600">
                      {input.title}
                    </label>
                    <input
                      type="text"
                      value={String(currentVal ?? "")}
                      maxLength={500}
                      onChange={(e) =>
                        handleChange(
                          integration.name,
                          input.name,
                          e.target.value,
                          false,
                        )
                      }
                      onBlur={() => submit(values, integration.name)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
    </div>
  );
}
