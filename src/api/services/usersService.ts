// Admin › Users (`/users`) and the Owner mirror
// (`/platform/institutes/{id}/users`). Every function takes the API base path,
// so one table serves both (docs/auth/05 §Users).
import type { Role } from "@/types/auth";
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type ApiUser = {
  id: string; // membership id
  name: string;
  email: string;
  phone_masked: string | null;
  role: Exclude<Role, "owner">;
  status: "invited" | "active" | "disabled";
  title: string | null;
  linked_to: string | { student_ids: string[] } | null;
  last_login_at: string | null;
  created_at: string;
  shared: boolean;
  sent_to?: string[];
  invite_url?: string;
};

export type UsersPage = {
  items: ApiUser[];
  total: number;
  page: number;
  page_size: number;
  counts: Partial<Record<Exclude<Role, "owner">, number>>;
};

export type LoginRow = {
  session_id: string;
  login_at: string;
  logout_at: string | null;
  last_seen_at: string;
  duration_s: number;
  ip: string | null;
  user_agent: string | null;
  end_reason: string | null;
  active: boolean;
};

export type CreateUserBody = {
  role: Exclude<Role, "owner">;
  name?: string;
  email: string;
  phone?: string;
  title?: string;
  link?: { student_ids?: string[] };
  send_link: boolean;
};

export const listUsers = (apiBase: string, pageSize = 100) =>
  call<UsersPage>(apiClient.get(apiBase, { params: { page_size: pageSize } }));

export const createUser = (apiBase: string, body: CreateUserBody) =>
  call<ApiUser>(apiClient.post(apiBase, body));

const action = (apiBase: string, id: string, name: string) =>
  apiClient.post(`${apiBase}/${id}/${name}`);

export const disableUser = (apiBase: string, id: string) =>
  call<void>(action(apiBase, id, "disable"));
export const enableUser = (apiBase: string, id: string) =>
  call<void>(action(apiBase, id, "enable"));
export const resendInvite = (apiBase: string, id: string) =>
  call<void>(action(apiBase, id, "invite"));
export const sendResetLink = (apiBase: string, id: string) =>
  call<{ sent_to: string[] }>(action(apiBase, id, "reset-link"));
export const signOutAll = (apiBase: string, id: string) =>
  call<void>(action(apiBase, id, "sign-out-all"));

export const loginHistory = (apiBase: string, id: string, days: number) =>
  call<LoginRow[]>(
    apiClient.get(`${apiBase}/${id}/login-history`, {
      params: {
        from: new Date(Date.now() - days * 24 * 3600_000).toISOString(),
      },
    })
  );
