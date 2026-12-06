import type { ApiErrorCode } from "@/api/services/identityService";
import type { Locale } from "@/hooks/useLocale";

// API `error` code → display copy for the public auth pages. Never show the raw
// API `message` (PRD identity README §Errors). `{n}` is filled in by the caller.

type ErrorCopy = Record<Locale, string>;

export const authErrors: Partial<Record<ApiErrorCode, ErrorCopy>> = {
  invalid_credentials: {
    en: "Email or password isn't right. After 5 wrong tries the account locks for 15 minutes.",
    bn: "ইমেইল বা পাসওয়ার্ড সঠিক নয়। ৫ বার ভুল হলে অ্যাকাউন্টটি ১৫ মিনিটের জন্য লক হবে।",
  },
  account_locked: {
    en: "Too many wrong tries. Try again in {n} minutes, or reset your password.",
    // TODO(bn)
    bn: "Too many wrong tries. Try again in {n} minutes, or reset your password.",
  },
  rate_limited: {
    en: "Too many attempts from this network. Wait a minute and try again.",
    // TODO(bn)
    bn: "Too many attempts from this network. Wait a minute and try again.",
  },
  network: {
    en: "Can't reach OneSchool. Check your connection and try again.",
    // TODO(bn)
    bn: "Can't reach OneSchool. Check your connection and try again.",
  },
  code_invalid: {
    en: "That code isn't right.",
    // TODO(bn)
    bn: "That code isn't right.",
  },
  code_expired: {
    en: "That code has expired. Send a new one.",
    // TODO(bn)
    bn: "That code has expired. Send a new one.",
  },
  institute_suspended: {
    en: "Your school has paused OneSchool. Ask your school office.",
    // TODO(bn)
    bn: "Your school has paused OneSchool. Ask your school office.",
  },
  role_disabled: {
    en: "The guardian dashboard is turned off at your school.",
    // TODO(bn)
    bn: "The guardian dashboard is turned off at your school.",
  },
  membership_unusable: {
    en: "Your account at {institute} is turned off. Ask your school office.",
    // TODO(bn)
    bn: "Your account at {institute} is turned off. Ask your school office.",
  },
  code_attempts_exceeded: {
    en: "Too many wrong codes. Send a new one.",
    // TODO(bn)
    bn: "Too many wrong codes. Send a new one.",
  },
  weak_password: {
    en: "This password is too common or contains your email. Choose another.",
    // TODO(bn)
    bn: "This password is too common or contains your email. Choose another.",
  },
  challenge_expired: {
    en: "That took too long. Sign in again.",
    // TODO(bn)
    bn: "That took too long. Sign in again.",
  },
};

export function authErrorText(
  code: ApiErrorCode,
  locale: Locale,
  values: { n?: number; institute?: string } = {}
) {
  const text = authErrors[code]?.[locale] ?? authErrors.network![locale];
  return text
    .replace("{n}", String(values.n ?? ""))
    .replace("{institute}", values.institute ?? "your school");
}
