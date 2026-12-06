import { useMemo } from "react";
import { useInstituteLogins } from "@/api/hooks/usePlatform";
import type { ApiLoginRow } from "@/api/services/platformService";
import { describeDevice } from "@/lib/userAgent";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { initialsOf } from "../shared/store";
import type { LoginRecord } from "./type";

// API → UI shapes for the Institute detail tabs.

const time = (iso: string) => format(parseISO(iso), "h:mm a").toLowerCase();

function dayOf(iso: string): LoginRecord["day"] {
  const days = differenceInCalendarDays(new Date(), parseISO(iso));
  return days === 0 ? "today" : days === 1 ? "yesterday" : "earlier";
}

const ENDED: Record<string, string> = {
  logout: "Signed out",
  expired: "Session expired",
  idle: "Signed out for inactivity",
  revoked: "Signed out by an admin",
  disabled: "Signed out: account turned off",
};

export function toLoginRecord(row: ApiLoginRow): LoginRecord {
  return {
    id: row.session_id,
    name: row.name,
    initials: initialsOf(row.name) || "?",
    role: row.role,
    action: row.active
      ? "Signed in · still active"
      : (ENDED[row.end_reason ?? ""] ?? "Signed in"),
    login: time(row.login_at),
    logout: row.logout_at ? time(row.logout_at) : null,
    device: describeDevice(row.user_agent).device,
    day: dayOf(row.login_at),
  };
}

/** Sign-ins of the last `days` days, mapped for LoginHistoryTable. */
export function useLoginRecords(instituteId: string, days = 7) {
  const query = useInstituteLogins(instituteId, days);
  const records = useMemo(
    () => (query.data?.items ?? []).map(toLoginRecord),
    [query.data]
  );
  return { query, records };
}
