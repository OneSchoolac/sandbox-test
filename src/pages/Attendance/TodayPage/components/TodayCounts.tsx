import type { AttendanceToday } from "@/api/services/attendanceService";
import { recordTone, RECORD_STATUSES } from "@/components/Attendance/rollCall";
import { StatCard } from "@/components/StatCard";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import {
  IconCalendarOff,
  IconClipboardList,
  IconClockHour4,
  IconUserCheck,
  IconUserX,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

const icons = {
  present: IconUserCheck,
  absent: IconUserX,
  late: IconClockHour4,
  leave: IconCalendarOff,
  not_taken: IconClipboardList,
};

/** Daily status counts for the whole school; two per row on phones. */
export function TodayCounts({ counts }: { counts: AttendanceToday["counts"] }) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const total = formatCount(counts.students, locale);
  const keys = [...RECORD_STATUSES, "not_taken"] as const;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
      {keys.map((key) => (
        <StatCard
          key={key}
          label={t(`today.counts.${key}`)}
          value={formatCount(counts[key], locale)}
          hint={t("today.countsHint", { total })}
          icon={icons[key]}
          tone={key === "not_taken" ? "neutral" : recordTone[key]}
          className="p-4 sm:p-5"
        />
      ))}
    </div>
  );
}
