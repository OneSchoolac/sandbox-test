import type { ApiAcademicYear } from "@/api/services/schoolService";
import { dhakaIso } from "@/utils/dhakaTime";
import type { Tone } from "@/lib/tones";
import type { FeeMethod } from "@/api/services/admissionsService";

// Shared by the admission list and detail pages.

export const NAME_KEYS = [
  "full_name_en",
  "student_name",
  "applicant_name",
  "given_name",
  "name",
];
const MOBILE_KEYS = ["guardian_mobile", "phone", "mobile"];

const firstText = (responses: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = responses[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
};

export const applicantName = (responses: Record<string, unknown>) =>
  firstText(responses, NAME_KEYS) ?? "—";
export const applicantNameBn = (responses: Record<string, unknown>) =>
  firstText(responses, ["full_name_bn"]);
export const guardianMobile = (responses: Record<string, unknown>) =>
  firstText(responses, MOBILE_KEYS);

/** Status colours (one local map, per the token rules). */
export const statusTone = (code: string): Tone =>
  (
    ({
      submitted: "neutral",
      under_review: "warning",
      called_for_test: "brand",
      called_for_meeting: "brand",
      accepted: "success",
      converted: "teal",
      waitlisted: "purple",
      rejected: "danger",
    }) as Record<string, Tone>
  )[code] ?? "neutral";

/** Statuses that come with an optional test/meeting time and venue (D12). */
export const SCHEDULE_STATUSES = ["called_for_test", "called_for_meeting"];

/** Test/meeting time from the date and time inputs; 10:00 when no time. */
export const scheduleIso = (date: string, time: string) =>
  dhakaIso(date, time || "10:00");

/** Reasons an SMS wasn't sent, for staff. */
export const smsSkipped: Record<string, string> = {
  no_mobile: "no valid guardian mobile",
  not_configured: "SMS isn't set up",
  quota_exhausted: "the plan's SMS quota is used up",
};

/** "SMS sent to 3 guardians · not sent to 1 (no valid guardian mobile)". */
export function describeSms(notification?: {
  queued: number;
  skipped: Record<string, number>;
}) {
  if (!notification) return "";
  const parts: string[] = [];
  if (notification.queued)
    parts.push(
      `SMS going to ${notification.queued} guardian${notification.queued === 1 ? "" : "s"}`
    );
  for (const [reason, count] of Object.entries(notification.skipped)) {
    parts.push(`SMS not sent to ${count} (${smsSkipped[reason] ?? reason})`);
  }
  return parts.join(" · ");
}

/**
 * `count` admission numbers starting at `first`, counting up its last run of
 * digits and keeping its padding: "S-27-009" → S-27-009, S-27-010, …
 * A start without digits gets "-1", "-2", … appended.
 */
export function numberSequence(first: string, count: number): string[] {
  const start = first.trim();
  if (!start) return Array(count).fill("");
  const match = /^(.*?)(\d+)(\D*)$/.exec(start);
  if (!match)
    return Array.from({ length: count }, (_, i) => `${start}-${i + 1}`);
  const [, prefix, digits, suffix] = match;
  return Array.from({ length: count }, (_, i) => {
    const next = String(BigInt(digits) + BigInt(i));
    return `${prefix}${next.padStart(digits.length, "0")}${suffix}`;
  });
}

/** How a form fee was paid at the office (pilot D10). */
export const FEE_METHODS: { value: FeeMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "bank", label: "Bank" },
  { value: "other", label: "Other" },
];

/** The first year after `yearId` that isn't closed. */
export function nextOpenYear(years: ApiAcademicYear[], yearId: string) {
  const current = years.find((item) => item.id === yearId);
  if (!current) return undefined;
  return [...years]
    .filter(
      (item) => item.starts_on > current.starts_on && item.status !== "closed"
    )
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on))[0];
}
