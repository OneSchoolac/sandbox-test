// Identity endpoints from docs/auth/05, backed by the real API
// (oneschool-dashboard-backend). Every function keeps the contract's request,
// response and error shape; failures are thrown as `ApiError`.
// Authentication calls use the server session.

import type { Me } from "@/types/auth";
import { isAxiosError } from "axios";
import { apiClient } from "../clients/apiClient";

export type ApiErrorCode =
  | "invalid_credentials"
  | "account_locked"
  | "rate_limited"
  | "code_invalid"
  | "code_expired"
  | "code_attempts_exceeded"
  | "challenge_expired"
  | "weak_password"
  | "email_unverified"
  | "membership_unusable"
  | "institute_suspended"
  | "role_disabled"
  | "student_login_below_min_class"
  | "email_taken"
  | "seat_limit_reached"
  | "last_admin"
  | "shared_account"
  | "validation_failed"
  | "unauthenticated"
  | "forbidden"
  | "origin_mismatch"
  | "support_access_off"
  | "not_found"
  | "network"
  // Owner console (docs/adr/0006; backend src/application/exceptions/platform.py)
  | "conflict"
  | "internal_error"
  | "service_unavailable"
  | "eiin_taken"
  | "slug_taken"
  | "already_suspended"
  | "not_suspended"
  | "same_plan"
  | "no_paid_period"
  | "no_billing_period"
  | "renewal_exists"
  | "transaction_taken"
  | "no_open_invoice"
  | "payment_decided"
  | "invoice_paid"
  | "invoice_void"
  | "invoice_not_open"
  | "insufficient_credit"
  | "document_reviewed"
  | "no_recipients"
  | "link_expired"
  | "subject_code_taken"
  | "subject_in_use"
  | "form_name_taken"
  | "form_changed"
  | "form_archived"
  | "form_empty"
  | "form_open"
  | "form_not_published"
  | "form_not_assignable"
  | "form_class_overlap"
  | "nothing_to_publish"
  // Exams and teacher results (backend docs/ard/0005)
  | "marks_incomplete"
  | "papers_not_submitted"
  | "paper_submitted"
  | "paper_not_submitted"
  | "paper_reopened"
  | "paper_already_reopened"
  | "paper_not_reopened"
  | "change_request_pending"
  | "change_request_decided"
  | "change_request_stale"
  | "year_end_invalid"
  | "year_end_pending";

export class ApiError extends Error {
  status: number;
  error: ApiErrorCode;
  /** Seconds, for 423 `account_locked` and 429 `rate_limited`. */
  retryAfter?: number;
  /** Field → message, for 400 `validation_failed` / `weak_password`. */
  fields?: Record<string, string>;
  /** The rest of the error body (`institute_name`, `email`, `reason`, …). */
  details: Record<string, unknown>;

  constructor(
    status: number,
    error: ApiErrorCode,
    retryAfter?: number,
    details: Record<string, unknown> = {}
  ) {
    super(error);
    this.status = status;
    this.error = error;
    this.retryAfter = retryAfter;
    this.details = details;
    this.fields = details.fields as Record<string, string> | undefined;
  }
}

export const isApiError = (value: unknown): value is ApiError =>
  value instanceof ApiError;

/** Axios error → ApiError with the API's `{error, message, ...}` body. */
export function toApiError(err: unknown): ApiError {
  if (isApiError(err)) return err;
  if (isAxiosError(err)) {
    if (!err.response) return new ApiError(0, "network");
    const body = (err.response.data ?? {}) as Record<string, unknown>;
    const header = Number(err.response.headers?.["retry-after"]);
    const retryAfter =
      typeof body.retry_after === "number"
        ? body.retry_after
        : Number.isFinite(header) && header > 0
          ? header
          : undefined;
    const code = (
      typeof body.error === "string" ? body.error : "network"
    ) as ApiErrorCode;
    return new ApiError(err.response.status, code, retryAfter, body);
  }
  return new ApiError(0, "network");
}

/** Runs a request and rethrows failures as `ApiError`. */
export async function call<T>(request: Promise<{ data: T }>): Promise<T> {
  try {
    return (await request).data;
  } catch (err) {
    throw toApiError(err);
  }
}

export type Channel = "sms" | "email";

export type SignedIn = { status: "ok"; me: Me };
export type CodeRequired = {
  status: "two_factor_required";
  challenge_id: string;
  sent_to: string;
  channel: Channel;
  channels: Channel[];
};

/** The generic line the API sends when it has no destinations to show. */
const GENERIC_SENT_TO = "If an account matches, we sent a code";

/** POST /auth/login */
export const login = (body: {
  email: string;
  password: string;
  remember: boolean;
}) => call<SignedIn | CodeRequired>(apiClient.post("/auth/login", body));

/** POST /auth/login/two-factor */
export const loginTwoFactor = (body: { challenge_id: string; code: string }) =>
  call<SignedIn>(apiClient.post("/auth/login/two-factor", body));

/** POST /auth/login/two-factor/resend */
export const resendTwoFactor = (body: {
  challenge_id: string;
  channel: Channel;
}) =>
  call<{ challenge_id: string; sent_to: string }>(
    apiClient.post("/auth/login/two-factor/resend", body)
  );

/** POST /auth/logout */
export const logout = () => call<void>(apiClient.post("/auth/logout"));

/** POST /auth/switch → the new `me` (session rotated server-side). */
export const switchMembership = (membershipId: string) =>
  call<Me>(apiClient.post("/auth/switch", { membership_id: membershipId }));

/**
 * POST /auth/password/forgot — always 202. `sent_to` is empty when the server
 * sent the generic line; the UI then shows its own generic copy.
 */
export async function forgotPassword(body: {
  identifier: string;
}): Promise<{ sent_to: string[] }> {
  const data = await call<{ sent_to: string[] }>(
    apiClient.post("/auth/password/forgot", body)
  );
  return { sent_to: data.sent_to.filter((s) => s !== GENERIC_SENT_TO) };
}

/** POST /auth/password/verify */
export const verifyResetCode = (body: { identifier: string; code: string }) =>
  call<void>(apiClient.post("/auth/password/verify", body));

/** POST /auth/password/reset — by code, or by an admin-sent link `token`. */
export const resetPassword = (
  body:
    | { identifier: string; code: string; password: string }
    | { token: string; password: string }
) => call<void>(apiClient.post("/auth/password/reset", body));

/** POST /auth/password/change. Ends other sessions; the current one is rotated. */
export const changePassword = (body: {
  current_password: string;
  new_password: string;
}) => call<void>(apiClient.post("/auth/password/change", body));

export type InviteInfo = {
  kind: "new_account" | "join" | "reset";
  name: string;
  email_masked: string;
  institute_name: string | null;
  role: string | null;
  scope: string | null;
};

/** POST /auth/invite/inspect */
export const inspectInvite = (token: string) =>
  call<InviteInfo>(apiClient.post("/auth/invite/inspect", { token }));

/** POST /auth/invite/accept — `password` for a new account, none for a join link. */
export const acceptInvite = (body: { token: string; password?: string }) =>
  call<SignedIn & { membership_id?: string }>(
    apiClient.post("/auth/invite/accept", body)
  );

/** POST /auth/email/confirm */
export const confirmEmail = (token: string) =>
  call<void>(apiClient.post("/auth/email/confirm", { token }));

/** POST /auth/signup — always 202. */
export const signup = (body: {
  institute_name: string;
  name: string;
  email: string;
  phone: string;
  password: string;
}) => call<void>(apiClient.post("/auth/signup", body));

/** POST /auth/signup/verify */
export const signupVerify = (body: { email: string; code: string }) =>
  call<SignedIn>(apiClient.post("/auth/signup/verify", body));

/** POST /auth/signup/resend */
export const signupResend = (email: string) =>
  call<void>(apiClient.post("/auth/signup/resend", { email }));
