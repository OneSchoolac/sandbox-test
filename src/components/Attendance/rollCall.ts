// Shared roll call wording and colours (spec attendance §Frontend): the
// teacher list, the register and My Today use these; the admin's views
// (#55, #56) can too. Status colours live in this one local tone map.
import type { TFunction } from "i18next";
import type {
  RecordStatus,
  RollCallItem,
  RollCallSection,
  RollCallStatus,
} from "@/api/services/attendanceService";
import { formatCount } from "@/i18n/format";
import type { Locale } from "@/i18n/locale";
import type { Tone } from "@/lib/tones";

export const RECORD_STATUSES: RecordStatus[] = [
  "present",
  "absent",
  "late",
  "leave",
];

export const recordTone: Record<RecordStatus, Tone> = {
  present: "success",
  absent: "danger",
  late: "warning",
  leave: "purple",
};

export const rollCallTone: Record<RollCallStatus, Tone> = {
  not_taken: "warning",
  submitted: "success",
  closed: "neutral",
};

/** Tap order: Present → Absent → Late → Leave → Present; Late is skipped when off. */
export function nextStatus(
  status: RecordStatus,
  lateEnabled: boolean,
): RecordStatus {
  const order = lateEnabled
    ? RECORD_STATUSES
    : RECORD_STATUSES.filter((s) => s !== "late");
  const at = order.indexOf(status);
  return order[(at + 1) % order.length] ?? "present";
}

/** "4:00 PM" in the school's time zone (Dhaka), Bangla digits in Bangla. */
export function formatSchoolTime(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export const labelOf = (section: RollCallSection, locale: Locale) =>
  locale === "bn" ? section.label_bn : section.label;

/** "Class 8 A", or "Class 9 A + Class 9 B" for a combined class. Drafts kept
 * on the phone before #54 have no `sections`. */
export const sectionLabel = (
  item: Pick<RollCallItem, "section"> & Partial<Pick<RollCallItem, "sections">>,
  locale: Locale,
) =>
  (item.sections?.length ? item.sections : [item.section])
    .map((s) => labelOf(s, locale))
    .join(" + ");

/** "Class 5 A · Daily roll call" / "Class 8 A · Period 3" / "Class 8 A · Last period (7)". */
export function rollCallTitle(
  t: TFunction<"attendance">,
  item: RollCallItem,
  locale: Locale,
) {
  const number =
    item.period_number == null ? "" : formatCount(item.period_number, locale);
  const what =
    item.kind === "once_a_day" || item.period_number == null
      ? t("register.onceADay")
      : item.last
        ? t("register.lastPeriod", { number })
        : t("register.period", { number });
  return `${sectionLabel(item, locale)} · ${what}`;
}

/** What is taught: "Biology · Biology group", "Assembly"; null for once a day. */
export function rollCallSubject(item: RollCallItem, locale: Locale) {
  const subject = item.subject
    ? locale === "bn"
      ? (item.subject.name_bn ?? item.subject.name)
      : item.subject.name
    : item.title;
  const parts = [subject, item.group_label].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/** The status line under a roll call: "Not taken", "Submitted, can be corrected until 4:00 PM", "Closed". */
export function rollCallStatusText(
  t: TFunction<"attendance">,
  item: RollCallItem,
  locale: Locale,
) {
  if (item.status === "submitted" && item.correctable_until) {
    return t("register.correctableUntil", {
      time: formatSchoolTime(item.correctable_until, locale),
    });
  }
  return t(`register.status.${item.status}`);
}
