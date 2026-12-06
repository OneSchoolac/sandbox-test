import { meQueryKey } from "@/api/hooks/useMe";
import { queryClient } from "@/api/queryClient";
import * as api from "@/api/services/usersService";
import { describeDevice } from "@/lib/userAgent";
import { initialsOf } from "@/lib/identity";
import { useQuery } from "@tanstack/react-query";
import { format, isToday, isYesterday } from "date-fns";
import { useMemo } from "react";
import type { AccountStatus, SignInRecord, UserAccount } from "./type";

const usersKey = (apiBase: string) => ["users", apiBase] as const;

const lastSignIn = (iso: string | null) => {
  if (!iso) return null;
  const at = new Date(iso);
  if (isToday(at)) return `Today, ${format(at, "HH:mm")}`;
  if (isYesterday(at)) return "Yesterday";
  return format(at, "d MMM");
};

const linkedTo = (user: api.ApiUser): string | null => {
  if (user.role === "teacher") return "Teacher profile";
  if (typeof user.linked_to === "string") return user.linked_to;
  if (user.linked_to && "student_ids" in user.linked_to) {
    const n = user.linked_to.student_ids.length;
    return n ? `${n} child${n === 1 ? "" : "ren"}` : null;
  }
  return null;
};

export const toAccount = (user: api.ApiUser): UserAccount => ({
  id: user.id,
  name: user.name,
  initials: initialsOf(user.name),
  role: user.role,
  email: user.email,
  linkedTo: linkedTo(user),
  status: user.status,
  lastSignIn: lastSignIn(user.last_login_at),
  contactsMasked: user.phone_masked ?? user.email,
  shared: user.shared,
});

export const useUserAccountsQuery = (apiBase: string) => useQuery({ queryKey: usersKey(apiBase), queryFn: () => api.listUsers(apiBase) });

export function useUserAccounts(apiBase: string): UserAccount[] {
  const query = useUserAccountsQuery(apiBase);
  return useMemo(() => (query.data?.items ?? []).map(toAccount), [query.data]);
}

const refresh = (apiBase: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: usersKey(apiBase) }),
    // Seats in `me` change with every create, disable and enable.
    queryClient.invalidateQueries({ queryKey: meQueryKey }),
  ]);

/** POST …/{id}/disable | enable. Throws ApiError (409 last_admin, seat_limit_reached). */
export async function setAccountStatus(
  apiBase: string,
  id: string,
  status: AccountStatus
) {
  if (status === "disabled") await api.disableUser(apiBase, id);
  else await api.enableUser(apiBase, id);
  await refresh(apiBase);
}

export async function createAccount(apiBase: string, body: api.CreateUserBody) {
  const created = await api.createUser(apiBase, body);
  await refresh(apiBase);
  return created;
}

/** Resend invite / reset link / sign out everywhere. Calls the account API. */
export async function accountAction(
  apiBase: string,
  id: string,
  kind: "invite" | "reset-link" | "sign-out-all"
): Promise<string[] | undefined> {
  if (kind === "invite") await api.resendInvite(apiBase, id);
  if (kind === "sign-out-all") await api.signOutAll(apiBase, id);
  if (kind === "reset-link")
    return (await api.sendResetLink(apiBase, id)).sent_to;
  return undefined;
}

const reasons: Record<string, string> = {
  revoked: "Signed out by an admin",
  password_changed: "Password changed",
  expired: "Timed out",
  disabled: "Account disabled",
  switched: "Switched to another school",
};

const span = (row: api.LoginRow) => {
  if (row.active) return null;
  const start = format(new Date(row.login_at), "HH:mm");
  const end = format(new Date(row.logout_at ?? row.last_seen_at), "HH:mm");
  const minutes = Math.round(row.duration_s / 60);
  const hours = Math.floor(minutes / 60);
  return `${start} → ${end} · ${hours ? `${hours} h ` : ""}${minutes % 60} m`;
};

export function useLoginHistory(
  apiBase: string,
  account: UserAccount,
  days: number
): SignInRecord[] {
  const query = useQuery({
    queryKey: ["login-history", apiBase, account.id, days],
    queryFn: () => api.loginHistory(apiBase, account.id, days),
  });
  return useMemo(() => {
    return (query.data ?? []).map((row) => ({
      id: row.session_id,
      at: row.login_at,
      span: span(row),
      device: describeDevice(row.user_agent).device,
      endReason:
        row.end_reason && row.end_reason !== "logout"
          ? reasons[row.end_reason]
          : undefined,
    }));
  }, [query.data]);
}
