import type { Me } from "@/types/auth";
// The signed-in person's own account: /me/* and /auth/sessions* (docs/auth/05).
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type MyProfile = {
  name: string;
  email: string;
  phone: string | null;
  phone_masked: string | null;
  photo_url: string | null;
  company?: string | null;
  office_address?: string | null;
  editable: string[];
  password_changed_at: string | null;
  pending: { email: string | null; phone: string | null };
};

export type MySession = {
  id: string;
  current: boolean;
  created_at: string;
  last_seen_at: string;
  ip: string | null;
  user_agent: string | null;
};

export type ChannelPrefs = { email: boolean; sms: boolean };

export type MyNotifications = {
  events: Record<string, ChannelPrefs>;
  daily_summary_time: string;
  quiet_hours: string;
};

export type MyRecord = {
  role: string;
  since: string;
  title: string | null;
  institute: { id: string; name: string } | null;
  admin_contact_name: string | null;
  email_masked: string | null;
};

export const getProfile = () => call<MyProfile>(apiClient.get("/me/profile"));

export const patchProfile = (body: {
  name?: string;
  company?: string;
  office_address?: string;
}) => call<MyProfile>(apiClient.patch("/me/profile", body));

export function uploadPhoto(file: File) {
  const form = new FormData();
  form.append("file", file);
  return call<{ photo_url: string }>(
    apiClient.post("/me/photo", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
}

export const deletePhoto = () => call<void>(apiClient.delete("/me/photo"));

export const requestEmailChange = (email: string) =>
  call<void>(apiClient.post("/me/email", { email }));

export const cancelEmailChange = () =>
  call<void>(apiClient.delete("/me/email"));

export const requestPhoneChange = (phone: string) =>
  call<{ sent_to: string }>(apiClient.post("/me/phone", { phone }));

export const confirmPhoneChange = (code: string) =>
  call<void>(apiClient.post("/me/phone/confirm", { code }));

export const getRecord = () => call<MyRecord>(apiClient.get("/me/record"));

export const getNotifications = () =>
  call<MyNotifications>(apiClient.get("/me/notifications"));

export type NotificationsPatch = {
  events?: Record<string, Partial<ChannelPrefs>>;
  daily_summary_time?: string;
  quiet_hours?: string;
};

export const patchNotifications = (body: NotificationsPatch) =>
  call<MyNotifications>(apiClient.patch("/me/notifications", body));

export const getSessions = () =>
  call<MySession[]>(apiClient.get("/auth/sessions"));

export const revokeSession = (id: string) =>
  call<void>(apiClient.delete(`/auth/sessions/${id}`));

export const revokeOtherSessions = () =>
  call<void>(apiClient.post("/auth/sessions/revoke-others"));

export type PreferencesPatch = {
  locale?: "en" | "bn" | null;
  /** null = follow the school's playful-effects mode. */
  playful_effects?: boolean | null;
};

/** PATCH /me/preferences — returns the fresh `me` payload. */
export const updatePreferences = (body: PreferencesPatch) =>
  call<Me>(apiClient.patch("/me/preferences", body));
