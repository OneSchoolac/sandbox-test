import { useCallback } from "react";
import { useLiveRefresh } from "@/pages/Dashboard/MyToday/useLiveRefresh";
import { IDLE_AFTER_MS } from "@/pages/Dashboard/MyToday/utils";
import { LIVE_DEFAULT_SECONDS } from "./live";

type PolledQuery = {
  data?: { refresh_seconds: number };
  refetch: () => unknown;
};

/**
 * Polls a live attendance query at the Owner's interval (from the answer
 * itself), only while the tab is visible and focused; pauses after idling.
 */
export function useLivePanel(query: PolledQuery) {
  const seconds = query.data?.refresh_seconds ?? LIVE_DEFAULT_SECONDS;
  const { refetch } = query;
  const live = useLiveRefresh({
    intervalSeconds: seconds,
    idleMs: IDLE_AFTER_MS,
    onRefresh: useCallback(() => void refetch(), [refetch]),
  });
  return { ...live, seconds };
}
