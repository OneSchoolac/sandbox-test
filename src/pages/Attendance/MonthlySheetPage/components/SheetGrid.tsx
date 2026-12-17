import { useTranslation } from "react-i18next";
import type {
  DayCell,
  MonthlySheet,
} from "@/api/services/attendanceService";
import { cellTone } from "@/components/Attendance/monthly";
import { formatCount, formatDateIn, formatPercent } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { toneClass, toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

export type OpenCell = {
  date: string;
  studentId: string;
  name: string;
};

type Props = {
  sheet: MonthlySheet;
  onOpen: (cell: OpenCell) => void;
};

const STICKY = "bg-card sticky left-0 z-10";

/** The month grid: names fixed on the left, one column per day, scrolls
 * sideways on a phone. Closed days are shaded and have no cell. */
export function SheetGrid({ sheet, onOpen }: Props) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();

  if (sheet.students.length === 0) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">
        {t("monthly.noStudents")}
      </p>
    );
  }

  const label = (cell: DayCell) => t(`monthly.cellStatus.${cell.status}`);

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-card overflow-hidden rounded-xl border">
        <div className="overflow-x-auto" tabIndex={0} aria-label={t("monthly.scrollHint")}>
          <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className={cn(
                    STICKY,
                    "border-b px-3 py-2 text-left font-medium",
                  )}
                >
                  {t("monthly.student")}
                </th>
                {sheet.days.map((day) => (
                  <th
                    key={day.date}
                    scope="col"
                    title={day.attendance_day ? undefined : t("monthly.closedHint")}
                    className={cn(
                      "w-9 border-b px-0.5 py-1 text-center text-xs font-medium",
                      !day.attendance_day && "bg-muted/60 text-muted-foreground",
                      day.date === sheet.today && "text-primary",
                    )}
                  >
                    <span className="block">
                      {formatDateIn(day.date, "d", locale)}
                    </span>
                    <span className="text-muted-foreground block font-normal">
                      {formatDateIn(day.date, "EEEEE", locale)}
                    </span>
                  </th>
                ))}
                <th
                  scope="col"
                  className="border-b px-3 py-2 text-right font-medium"
                >
                  {t("monthly.percent")}
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.students.map((student) => {
                const name =
                  locale === "bn" && student.name_bn
                    ? student.name_bn
                    : student.name;
                return (
                  <tr key={student.student_id}>
                    <th
                      scope="row"
                      className={cn(
                        STICKY,
                        "max-w-40 border-b px-3 py-1.5 text-left font-normal",
                      )}
                    >
                      <span className="block truncate font-medium">
                        {name}
                      </span>
                      {student.roll_number !== null && (
                        <span className="text-muted-foreground text-xs">
                          {t("register.roll", {
                            number: formatCount(student.roll_number, locale),
                          })}
                        </span>
                      )}
                    </th>
                    {sheet.days.map((day) => {
                      const cell = student.cells[day.date];
                      if (!day.attendance_day || !cell) {
                        return (
                          <td
                            key={day.date}
                            className="bg-muted/60 border-b"
                            aria-label={t("monthly.closed")}
                          />
                        );
                      }
                      const quiet =
                        cell.status === "not_enrolled" ||
                        cell.status === "upcoming";
                      const dateText = formatDateIn(day.date, "d MMMM", locale);
                      return (
                        <td key={day.date} className="border-b p-0.5 text-center">
                          <button
                            type="button"
                            disabled={quiet}
                            onClick={() =>
                              onOpen({
                                date: day.date,
                                studentId: student.student_id,
                                name,
                              })
                            }
                            aria-label={t("monthly.cellLabel", {
                              name,
                              date: dateText,
                              status: label(cell),
                            })}
                            title={label(cell)}
                            className={cn(
                              "focus-visible:ring-ring/50 relative flex size-8 items-center justify-center rounded-md text-xs font-semibold outline-none focus-visible:ring-[3px]",
                              !quiet && toneClass[cellTone[cell.status]],
                              quiet && "text-muted-foreground",
                            )}
                          >
                            {quiet ? null : t(`monthly.short.${cell.status}`)}
                            {cell.missing_later && (
                              <span
                                className={cn(
                                  "absolute top-0.5 right-0.5 size-1.5 rounded-full",
                                  toneDotClass.danger,
                                )}
                                aria-hidden
                              />
                            )}
                          </button>
                        </td>
                      );
                    })}
                    <td className="border-b px-3 text-right font-medium tabular-nums">
                      {student.percentage === null
                        ? "—"
                        : formatPercent(student.percentage, 1, locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Legend />
    </div>
  );
}

function Legend() {
  const { t } = useTranslation("attendance");
  const items = ["present", "absent", "late", "leave", "not_taken"] as const;
  return (
    <ul
      aria-label={t("monthly.legend")}
      className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
    >
      {items.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span
            className={cn(
              "flex size-6 items-center justify-center rounded-md font-semibold",
              status === "not_taken" ? "bg-muted" : toneClass[cellTone[status]],
            )}
          >
            {t(`monthly.short.${status}`)}
          </span>
          {t(`monthly.cellStatus.${status}`)}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="bg-muted/60 size-6 rounded-md border" aria-hidden />
        {t("monthly.closed")}
      </li>
      <li className="flex items-center gap-1.5" title={t("monthly.missingLaterHint")}>
        <span
          className={cn("size-2 rounded-full", toneDotClass.danger)}
          aria-hidden
        />
        {t("monthly.missingLater")}
      </li>
    </ul>
  );
}
