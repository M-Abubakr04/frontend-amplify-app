"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  CalendarEvent,
  EventsListParams,
  EventsListResponse,
  CreateEventPayload,
  UpdateEventPayload,
} from "@/types/events";
import { apiClient } from "@/lib/api-client";

const PROFILE_EVENTS_LIST_KEY = "profile-events-list";

const V2_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL_V2,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? "60000", 10),
};

/** GET /profiles/:id/events (v2) – list events for a profile */
export function useProfileEventsList(
  profileId: number | string | null,
  params: EventsListParams = {},
) {
  const id = profileId == null ? null : String(profileId);
  const { page = 1, limit = 10, date_from, date_to } = params;
  return useQuery({
    queryKey: [PROFILE_EVENTS_LIST_KEY, id, page, limit, date_from, date_to],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const requestParams: Record<string, unknown> = {
        page,
        limit,
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
      };
      const res = await apiClient.get<EventsListResponse>(`/profiles/${id}/events`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profiles/:id/events (v2) – all events (no limit) for calendar view */
export function useProfileEventsAll(
  profileId: number | string | null,
  params: { date_from?: string; date_to?: string } = {},
) {
  const id = profileId == null ? null : String(profileId);
  const { date_from, date_to } = params;
  return useQuery({
    queryKey: [PROFILE_EVENTS_LIST_KEY, id, "all", date_from, date_to],
    queryFn: async () => {
      if (!id) throw new Error("Profile id required");
      const requestParams: Record<string, unknown> = {
        page: 1,
        limit: 500,
        ...(date_from ? { date_from } : {}),
        ...(date_to ? { date_to } : {}),
      };
      const res = await apiClient.get<EventsListResponse>(`/profiles/${id}/events`, {
        params: requestParams,
        ...V2_CONFIG,
      });
      return res.data;
    },
    enabled: id != null && id !== "",
  });
}

/** GET /profiles/:id/events/:eventId (v2) – single event */
export function useProfileEvent(
  profileId: number | string | null,
  eventId: number | null,
  enabled: boolean,
) {
  const id = profileId == null ? null : String(profileId);
  return useQuery({
    queryKey: ["profile-event", id, eventId],
    queryFn: async () => {
      if (!id || eventId == null) throw new Error("Profile id and event id required");
      const res = await apiClient.get<{
        single?: CalendarEvent;
        data?: CalendarEvent;
      }>(`/profiles/${id}/events/${eventId}`, V2_CONFIG);
      return res.data?.single ?? res.data?.data;
    },
    enabled: Boolean(id && eventId != null && enabled),
  });
}

/** POST /accounts/:accountId/events (v2) – create */
export function useCreateEvent(accountId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateEventPayload) => {
      if (accountId == null) throw new Error("Account id required");
      await apiClient.post(`/accounts/${accountId}/events`, data, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_EVENTS_LIST_KEY] });
      toast.success("Event created.");
    },
    onError: () => {
      toast.error("Failed to create event.");
    },
  });
}

/** PUT /accounts/:accountId/events/:eventId (v2) – update */
export function useUpdateEvent(accountId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateEventPayload) => {
      if (accountId == null) throw new Error("Account id required");
      await apiClient.put(`/accounts/${accountId}/events/${data.id}`, data, V2_CONFIG);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_EVENTS_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: ["profile-event"] });
      toast.success("Event updated.");
    },
    onError: () => {
      toast.error("Failed to update event.");
    },
  });
}

/** DELETE /accounts/:accountId/events (v2) – bulk delete */
export function useDeleteEvents(accountId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (accountId == null) throw new Error("Account id required");
      await apiClient.delete(`/accounts/${accountId}/events`, {
        data: { ids },
        ...V2_CONFIG,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_EVENTS_LIST_KEY] });
      toast.success("Event(s) deleted.");
    },
    onError: () => {
      toast.error("Failed to delete event(s).");
    },
  });
}

/** POST /accounts/:accountId/events/complete (v2) – mark events completed */
export function useCompleteEvents(accountId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      if (accountId == null) throw new Error("Account id required");
      await apiClient.post(
        `/accounts/${accountId}/events/complete`,
        { ids },
        V2_CONFIG,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PROFILE_EVENTS_LIST_KEY] });
      toast.success("Event(s) marked as completed.");
    },
    onError: () => {
      toast.error("Failed to complete event(s).");
    },
  });
}
