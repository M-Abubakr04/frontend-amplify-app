"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useOnlineStatus } from "@/lib/online-status";

export function ReconnectRefetch() {
  const queryClient = useQueryClient();
  const { online, syncing } = useOnlineStatus();
  const prevOnline = useRef(online);
  const prevSyncing = useRef(syncing);

  useEffect(() => {
    if (online && !prevOnline.current) {
      queryClient.invalidateQueries({ queryKey: ["groups-list"] });
      queryClient.invalidateQueries({ queryKey: ["users-list"] });
      queryClient.invalidateQueries({ queryKey: ["profiles-list"] });
    }
    prevOnline.current = online;
  }, [online, queryClient]);

  useEffect(() => {
    if (prevSyncing.current && !syncing) {
      queryClient.invalidateQueries({ queryKey: ["groups-list"] });
      queryClient.invalidateQueries({ queryKey: ["users-list"] });
      queryClient.invalidateQueries({ queryKey: ["profiles-list"] });
      queryClient.invalidateQueries({ queryKey: ["group-detail"] });
    }
    prevSyncing.current = syncing;
  }, [syncing, queryClient]);

  return null;
}
