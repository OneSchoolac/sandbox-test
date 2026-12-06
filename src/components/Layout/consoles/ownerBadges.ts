import { useInstituteKpis, usePaymentsSummary } from "@/api/hooks/usePlatform";
import type { NavBadge } from "./type";

// Live sidebar counts for the Owner console (were fixed mock numbers).

export function useInstitutesBadge(): NavBadge | undefined {
  const total = useInstituteKpis().data?.total_institutes;
  return total === undefined ? undefined : { label: String(total), tone: "neutral" };
}

export function useDueBadge(): NavBadge | undefined {
  const owing = usePaymentsSummary().data?.outstanding_institutes;
  return owing ? { label: `${owing} due`, tone: "warning" } : undefined;
}
