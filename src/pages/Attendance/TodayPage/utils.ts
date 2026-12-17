import type {
  AttendanceToday,
  TodayStudent,
  TodaySubject,
} from "@/api/services/attendanceService";
import { formatCount } from "@/i18n/format";
import type { Locale } from "@/i18n/locale";
import type { TFunction } from "i18next";

export type NotTakenItem = AttendanceToday["not_taken"][number];

export const studentName = (student: TodayStudent, locale: Locale) =>
  locale === "bn" ? (student.name_bn ?? student.name) : student.name;

export const subjectName = (subject: TodaySubject | null, locale: Locale) =>
  subject
    ? locale === "bn"
      ? (subject.name_bn ?? subject.name)
      : subject.name
    : null;

/** "Daily roll call" / "Period 3" / "Last period (7)", reusing the register wording. */
export function periodText(
  t: TFunction<"attendance">,
  item: { period_number: number | null; last?: boolean },
  locale: Locale
) {
  if (item.period_number == null) return t("register.onceADay");
  const number = formatCount(item.period_number, locale);
  return item.last
    ? t("register.lastPeriod", { number })
    : t("register.period", { number });
}

export const rollText = (
  t: TFunction<"attendance">,
  roll: number | null,
  locale: Locale
) =>
  roll == null ? null : t("today.roll", { roll: formatCount(roll, locale) });
