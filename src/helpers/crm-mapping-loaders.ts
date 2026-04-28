"use client";

import {
  fetchExternals,
  searchTmEvents,
  searchTmGroups,
  searchTmProfiles,
  searchTmUsers,
} from "@/hooks/use-crm";
import { getExternalDisplayName } from "@/helpers/crm";
import type { CrmExternalMappingDropdownOption, CrmModule } from "@/types/crm";

export async function loadCrmMappingDropdownOptions(
  accountId: number,
  crmId: number,
  module: CrmModule,
  search: string,
): Promise<CrmExternalMappingDropdownOption[]> {
  const params: { page: number; limit: number; search?: string } = {
    page: 1,
    limit: 500,
  };
  if (search) params.search = search;
  const data = await fetchExternals(accountId, crmId, module, params);
  return data.list
    .filter((e) => !e.is_mapped)
    .map((e) => ({ id: e.id, label: getExternalDisplayName(e) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export async function loadTmMappingDropdownOptions(
  module: CrmModule,
  search: string,
  accountId: number,
): Promise<CrmExternalMappingDropdownOption[]> {
  switch (module) {
    case "groups": {
      const items = await searchTmGroups(search);
      return (items ?? []).map((g: { id: number; name?: string }) => ({
        id: g.id,
        label: g.name || "—",
      }));
    }
    case "users": {
      const items = await searchTmUsers(search);
      return (items ?? []).map(
        (u: {
          id: number;
          fullName?: string;
          name?: string;
          first_name?: string;
          last_name?: string;
        }) => ({
          id: u.id,
          label:
            u.fullName ||
            u.name ||
            [u.first_name, u.last_name].filter(Boolean).join(" ") ||
            "—",
        }),
      );
    }
    case "profiles": {
      const items = await searchTmProfiles(search);
      return (items ?? []).flatMap(
        (p: {
          profile_id?: number;
          id?: number;
          name?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
        }): CrmExternalMappingDropdownOption[] => {
          const id = p.profile_id ?? p.id;
          if (id == null) return [];
          return [
            {
              id,
              label:
                p.name ||
                [p.first_name, p.last_name].filter(Boolean).join(" ") ||
                p.email ||
                "—",
            },
          ];
        },
      );
    }
    case "events": {
      const items = await searchTmEvents(accountId);
      return (items ?? []).map((e: { id: number; title?: string; name?: string }) => ({
        id: e.id,
        label: e.title || e.name || "—",
      }));
    }
  }
}
