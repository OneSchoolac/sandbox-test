import { meQueryKey } from "@/api/hooks/useMe";
import { queryClient } from "@/api/queryClient";
import * as api from "@/api/services/accountService";
import { describeDevice } from "@/lib/userAgent";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { useMemo } from "react";
import { initialNotifications, type ProfileValues } from "./data";
import type { NotificationPref, Session } from "./type";
import i18n from "@/i18n";
import { dateLocale, localizedDigits } from "@/i18n/format";

// The Account page's data, from /me/* and /auth/sessions (docs/auth/05 §Self).
// Same function names as the former in-memory store, so the tabs are unchanged.

const keys = {
  profile: ["me", "profile"] as const,
  sessions: ["me", "sessions"] as const,
  notifications: ["me", "notifications"] as const,
};

const refresh = (...which: (keyof typeof keys)[]) =>
  Promise.all(
    which.map((k) => queryClient.invalidateQueries({ queryKey: keys[k] }))
  );

/** "+8801712345678" → "1712-345678" (the form shows +880 as a fixed prefix). */
const localMobile = (phone: string | null) => {
  const digits = phone?.replace(/^\+880/, "") ?? "";
  return digits.length === 10
    ? `${digits.slice(0, 4)}-${digits.slice(4)}`
    : digits;
};
/** "1712-345678" → "+8801712345678" */
export const e164Mobile = (mobile: string) =>
  `+880${mobile.replace(/\D/g, "")}`;

// "8:00 pm" ↔ "20:00", the format the API stores.
const to24h = (label: string) => {
  const [, h, m, ampm] =
    /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(label.trim()) ?? [];
  if (!h) return label;
  const hour = (Number(h) % 12) + (ampm.toLowerCase() === "pm" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${m}`;
};
const to12h = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h)) return value;
  return `${h % 12 || 12}:${String(m ?? 0).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
};
const eventKey = (id: string) => id.replace(/-/g, "_");

function lastActive(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  return ms < 2 * 60_000
    ? i18n.t("security.activeNow", { ns: "account" })
    : localizedDigits(
        formatDistanceToNowStrict(new Date(iso), {
          addSuffix: true,
          locale: dateLocale(),
        })
      );
}

const toSession = (s: api.MySession): Session => ({
  id: s.id,
  ...describeDevice(s.user_agent),
  location: "",
  ip: s.ip ?? undefined,
  lastActive: s.current
    ? i18n.t("security.activeNow", { ns: "account" })
    : lastActive(s.last_seen_at),
  current: s.current,
});

export function useAccount() {
  const profile = useQuery({ queryKey: keys.profile, queryFn: api.getProfile });
  const sessions = useQuery({
    queryKey: keys.sessions,
    queryFn: api.getSessions,
  });
  const prefs = useQuery({
    queryKey: keys.notifications,
    queryFn: api.getNotifications,
  });

  return useMemo(() => {
    const p = profile.data;
    const notifications: NotificationPref[] = initialNotifications.map(
      (item) => ({
        ...item,
        ...(prefs.data?.events[eventKey(item.id)] ?? {}),
      })
    );
    return {
      loading: profile.isPending,
      editable: p?.editable ?? [],
      profile: {
        fullName: p?.name ?? "",
        email: p?.email ?? "",
        mobile: localMobile(p?.phone ?? null),
        company: p?.company ?? "",
        address: p?.office_address ?? "",
      } satisfies ProfileValues,
      pendingEmail: p?.pending.email ?? undefined,
      photoUrl: p?.photo_url ?? undefined,
      passwordChangedAt: p?.password_changed_at ?? undefined,
      notifications,
      summaryTime: to12h(prefs.data?.daily_summary_time ?? "20:00"),
      quietHours: prefs.data?.quiet_hours ?? "22-7",
      sessions: (sessions.data ?? []).map(toSession),
    };
  }, [profile.data, profile.isPending, prefs.data, sessions.data]);
}

/** Uploads a photo, or removes it with `undefined`. */
export async function setPhoto(file: File | undefined) {
  if (file) await api.uploadPhoto(file);
  else await api.deletePhoto();
  await Promise.all([
    refresh("profile"),
    queryClient.invalidateQueries({ queryKey: meQueryKey }),
  ]);
}

/** PATCH /me/profile with the fields this role may change directly. */
export async function saveProfile(values: ProfileValues, editable: string[]) {
  const body: Parameters<typeof api.patchProfile>[0] = {};
  if (editable.includes("name")) body.name = values.fullName;
  if (editable.includes("company")) body.company = values.company;
  if (editable.includes("office_address")) body.office_address = values.address;
  await api.patchProfile(body);
  await Promise.all([
    refresh("profile"),
    queryClient.invalidateQueries({ queryKey: meQueryKey }),
  ]);
}

/** POST /me/email: the email changes only once its link is opened. */
export async function requestEmailChange(email: string) {
  await api.requestEmailChange(email);
  await refresh("profile");
}

export async function cancelEmailChange() {
  await api.cancelEmailChange();
  await refresh("profile");
}

/** After /auth/email/confirm (the /confirm-email page) the profile is stale. */
export async function confirmEmailChange() {
  await Promise.all([
    refresh("profile"),
    queryClient.invalidateQueries({ queryKey: meQueryKey }),
  ]);
  return true;
}

export async function signOutSession(id: string) {
  await api.revokeSession(id);
  await refresh("sessions");
}

export async function signOutOthers() {
  await api.revokeOtherSessions();
  await refresh("sessions");
}

/** A new password signs every other device out (Figma 05.01). */
export const passwordChanged = () => refresh("profile", "sessions");

const patchPrefs = async (body: api.NotificationsPatch) => {
  queryClient.setQueryData(
    keys.notifications,
    await api.patchNotifications(body)
  );
};

export const setNotification = (
  id: string,
  channel: "email" | "sms",
  on: boolean
) => patchPrefs({ events: { [eventKey(id)]: { [channel]: on } } });

export const setAllNotifications = (on: boolean) =>
  patchPrefs({
    events: Object.fromEntries(
      initialNotifications.map((item) => [
        eventKey(item.id),
        { email: on, sms: on },
      ])
    ),
  });

export const setSummaryTime = (summaryTime: string) =>
  patchPrefs({ daily_summary_time: to24h(summaryTime) });

export const setQuietHours = (quietHours: string) =>
  patchPrefs({ quiet_hours: quietHours });
