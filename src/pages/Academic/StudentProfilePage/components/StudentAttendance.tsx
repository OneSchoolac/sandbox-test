import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useStudentAttendance } from "@/api/hooks/useAttendance";
import { cellTone, monthOf } from "@/components/Attendance/monthly";
import { MonthPicker } from "@/components/Attendance/MonthPicker";
import { RECORD_STATUSES, labelOf } from "@/components/Attendance/rollCall";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { formatCount, formatDateIn, formatPercent } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { toneClass, toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

/** Student profile › Attendance: real month and year-to-date percentages and
 * the monthly calendar (AT-A-10). Weeks start on Saturday, as in Bangladesh. */
export function StudentAttendance({ studentId }: { studentId: string }) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const [month, setMonth] = useState(monthOf());
  const query = useStudentAttendance(studentId, month);
  const weekdays = t("studentTab.weekdaysShort").split(",");

  return (
    <div className="flex flex-col gap-4">
      <MonthPicker month={month} onChange={setMonth} />
      <QueryState query={query} label={t("studentTab.loadLabel")} loadingClassName="h-80">
        {query.data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Stat
                label={t("studentTab.month")}
                value={query.data.month_percentage}
                hint={query.data.section ? labelOf(query.data.section, locale) : null}
              />
              <Stat
                label={t("studentTab.year", { year: query.data.year?.name ?? "—" })}
                value={query.data.year_percentage}
                hint={null}
              />
            </div>
            <Card>
              <CardHeader>
                <CardTitle>{t("studentTab.calendar")}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid grid-cols-7 gap-1 text-center text-xs" role="grid">
                  {weekdays.map((d) => (
                    <div key={d} className="text-muted-foreground py-1 font-medium" role="columnheader">
                      {d}
                    </div>
                  ))}
                  {Array.from({
                    length: (new Date(`${query.data.month}-01T00:00:00`).getDay() + 1) % 7,
                  }).map((_, i) => (
                    <div key={`pad-${i}`} aria-hidden />
                  ))}
                  {query.data.days.map((day) => {
                    const status = day.attendance_day ? day.status : undefined;
                    const loud =
                      status && !["not_enrolled", "upcoming", "not_taken"].includes(status);
                    const text = status
                      ? t(`monthly.cellStatus.${status}`)
                      : t("monthly.closed");
                    return (
                      <div
                        key={day.date}
                        role="gridcell"
                        aria-label={`${formatDateIn(day.date, "d MMMM", locale)}: ${text}`}
                        title={text}
                        className={cn(
                          "relative flex aspect-square min-h-9 flex-col items-center justify-center rounded-md",
                          !day.attendance_day && "bg-muted/60 text-muted-foreground",
                          loud && status && toneClass[cellTone[status]],
                          status === "not_taken" && "border border-dashed",
                          (status === "not_enrolled" || status === "upcoming") &&
                            "text-muted-foreground",
                        )}
                      >
                        <span className="font-semibold">{formatDateIn(day.date, "d", locale)}</span>
                        {loud && status && (
                          <span className="text-[10px] leading-none">{t(`monthly.short.${status}`)}</span>
                        )}
                        {day.missing_later && (
                          <span
                            className={cn("absolute top-1 right-1 size-1.5 rounded-full", toneDotClass.danger)}
                            aria-hidden
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {[...RECORD_STATUSES, "not_taken" as const].map((s) => (
                    <li key={s} className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "size-2.5 rounded-full",
                          s === "not_taken" ? "bg-muted-foreground" : toneDotClass[cellTone[s]],
                        )}
                        aria-hidden
                      />
                      {t(`monthly.cellStatus.${s}`)}: {formatCount(query.data.counts[s], locale)}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </>
        )}
      </QueryState>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | null; hint: string | null }) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  return (
    <Card>
      <CardContent className="flex flex-col gap-1">
        <span className="text-muted-foreground text-sm">{label}</span>
        <span className="text-2xl font-bold tabular-nums">
          {value === null ? t("studentTab.noData") : formatPercent(value, 1, locale)}
        </span>
        {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
      </CardContent>
    </Card>
  );
}
