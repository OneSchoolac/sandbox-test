// Shared wording for the live attendance panels (admin dashboard, teacher My Today).
import type { TFunction } from "i18next";
import type {
  LiveRollCall,
  LiveState,
  LiveTeacher,
} from "@/api/services/attendanceService";
import { formatCount, localizedDigits } from "@/i18n/format";
import type { Locale } from "@/i18n/locale";
import type { Tone } from "@/lib/tones";
import { labelOf } from "../rollCall";

/** Poll interval until the first answer brings the Owner's setting. */
export const LIVE_DEFAULT_SECONDS = 60;

export const liveTone: Record<LiveState, Tone> = {
  done: "success",
  now: "brand",
  upcoming: "neutral",
  overdue: "danger",
  due: "warning",
};

export const teacherName = (teacher: LiveTeacher, locale: Locale) =>
  locale === "bn" ? (teacher.name_bn ?? teacher.name) : teacher.name;

/** "Class 8 A · Period 3" / "Class 8 A · Daily roll call". */
export function liveTitle(
  t: TFunction<"attendance">,
  item: LiveRollCall,
  locale: Locale
) {
  const number =
    item.period_number == null ? "" : formatCount(item.period_number, locale);
  const what =
    item.kind === "once_a_day" || item.period_number == null
      ? t("register.onceADay")
      : item.last
        ? t("register.lastPeriod", { number })
        : t("register.period", { number });
  return `${labelOf(item.section, locale)} · ${what}`;
}

/** "10:00–10:45" (school time), or "All day" when there is no routine. */
export function liveTime(
  t: TFunction<"attendance">,
  item: LiveRollCall,
  locale: Locale
) {
  if (!item.starts_at || !item.ends_at) return t("live.noTime");
  return localizedDigits(
    t("live.timeRange", { from: item.starts_at, to: item.ends_at }),
    locale
  );
}

/** Subject, group and who takes it: "Bangla · T3 · Covering for T1". */
export function liveDetail(
  t: TFunction<"attendance">,
  item: LiveRollCall,
  locale: Locale,
  withTeacher: boolean
) {
  const subject = item.subject
    ? locale === "bn"
      ? (item.subject.name_bn ?? item.subject.name)
      : item.subject.name
    : null;
  const parts = [subject, item.group_label];
  if (withTeacher) {
    parts.push(
      item.teacher
        ? teacherName(item.teacher, locale)
        : item.admin_only
          ? t("live.adminOnly")
          : t("live.noTeacher")
    );
  }
  if (item.covering_for) {
    parts.push(
      t("live.covering", { name: teacherName(item.covering_for, locale) })
    );
  }
  return parts.filter(Boolean).join(" · ");
}
