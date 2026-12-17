import { IconNote, IconNotes } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { RegisterStudent } from "@/api/services/attendanceService";
import Avatar from "@/components/common/Avatar";
import AvatarFallback from "@/components/common/Avatar/AvatarFallback";
import AvatarImage from "@/components/common/Avatar/AvatarImage";
import { recordTone } from "@/components/Attendance/rollCall";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { toneClass, toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { initialsOf, studentName, type Mark } from "../draft";

type StudentRowProps = {
  student: RegisterStudent;
  mark: Mark;
  disabled: boolean;
  onTap: () => void;
  onNote: () => void;
};

/** One student: the whole row is the tap target (AT-T-04); the note button sits apart. */
export function StudentRow({
  student,
  mark,
  disabled,
  onTap,
  onNote,
}: StudentRowProps) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const name = studentName(student, locale);
  const roll =
    student.roll_number == null
      ? "–"
      : formatCount(student.roll_number, locale);
  const label = t(`register.statuses.${mark.status}`);
  const tone = recordTone[mark.status];

  return (
    <div className="flex items-stretch">
      <button
        type="button"
        onClick={onTap}
        disabled={disabled}
        aria-label={[
          t("register.changeStatus", { name, roll, status: label }),
          student.missing_earlier && t("register.missingEarlierHint"),
          student.low_attendance && t("register.lowAttendanceHint"),
        ]
          .filter(Boolean)
          .join(" ")}
        className="hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-16 min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 sm:gap-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset disabled:cursor-default disabled:hover:bg-transparent sm:px-5"
      >
        <span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-semibold tabular-nums">
          {roll}
        </span>
        <Avatar className="size-9 shrink-0 sm:size-10">
          {student.photo_url && <AvatarImage src={student.photo_url} alt="" />}
          <AvatarFallback className="text-xs font-semibold">
            {initialsOf(student.name)}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{name}</span>
          {(student.missing_earlier || student.low_attendance) && (
            <span className="mt-0.5 flex flex-wrap gap-1">
              {student.missing_earlier && (
                <span
                  title={t("register.missingEarlierHint")}
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs font-medium",
                    toneClass.danger,
                  )}
                >
                  {t("register.missingEarlier")}
                </span>
              )}
              {student.low_attendance && (
                <span
                  title={t("register.lowAttendanceHint")}
                  className={cn(
                    "rounded px-1.5 py-0.5 text-xs font-medium",
                    toneClass.warning,
                  )}
                >
                  {t("register.lowAttendance")}
                </span>
              )}
            </span>
          )}
          {mark.note && (
            <span className="text-muted-foreground block truncate text-sm">
              {mark.note}
            </span>
          )}
        </span>
        <span
          className={cn(
            "inline-flex min-w-[4.5rem] shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-semibold sm:min-w-24 sm:px-3",
            toneClass[tone],
          )}
        >
          <span
            className={cn("size-2 rounded-full", toneDotClass[tone])}
            aria-hidden
          />
          {label}
        </span>
      </button>
      <button
        type="button"
        onClick={onNote}
        disabled={disabled}
        className={cn(
          "hover:bg-muted/50 focus-visible:ring-ring/50 flex w-12 shrink-0 items-center justify-center border-l sm:w-14 outline-none focus-visible:ring-[3px] focus-visible:ring-inset disabled:opacity-50",
          mark.note ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {mark.note ? (
          <IconNotes className="size-5" aria-hidden />
        ) : (
          <IconNote className="size-5" aria-hidden />
        )}
        <span className="sr-only">
          {mark.note
            ? t("register.editNote", { name })
            : t("register.addNote", { name })}
        </span>
      </button>
    </div>
  );
}
