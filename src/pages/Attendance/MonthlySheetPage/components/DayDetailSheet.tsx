import { Link } from "@tanstack/react-router";
import { IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSectionDay } from "@/api/hooks/useAttendance";
import {
  recordTone,
  rollCallSubject,
  rollCallTitle,
  rollCallTone,
} from "@/components/Attendance/rollCall";
import Button from "@/components/common/Button";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import type { OpenCell } from "./SheetGrid";

type Props = {
  sectionId: string;
  cell: OpenCell | null;
  /** The admin may open any roll call to correct or fill it in. */
  canCorrect: boolean;
  onClose: () => void;
};

/** Tapping a cell: each roll call's result for that student and day (AT-A-08). */
export function DayDetailSheet({ sectionId, cell, canCorrect, onClose }: Props) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const day = useSectionDay(sectionId, cell?.date ?? null);
  const student = day.data?.students.find(
    (s) => s.student_id === cell?.studentId,
  );

  return (
    <Sheet open={!!cell} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle>
            {cell
              ? t("monthly.dayTitle", {
                  name: cell.name,
                  date: formatDateIn(cell.date, "EEEE, d MMMM", locale),
                })
              : ""}
          </SheetTitle>
          <SheetDescription>{t("monthly.dayDescription")}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          {cell && (
            <QueryState query={day} label={t("monthly.loadDay")} loadingClassName="h-40">
              {day.data && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground text-sm">
                      {t("monthly.dailyStatus")}
                    </span>
                    {student?.day ? (
                      <span className="flex flex-wrap justify-end gap-1.5">
                        <StatusBadge tone={recordTone[student.day.status]} dot>
                          {t(`register.statuses.${student.day.status}`)}
                        </StatusBadge>
                        {student.day.missing_later && (
                          <StatusBadge tone="danger">
                            {t("monthly.missingLater")}
                          </StatusBadge>
                        )}
                      </span>
                    ) : (
                      <StatusBadge tone="neutral">
                        {t("monthly.cellStatus.not_taken")}
                      </StatusBadge>
                    )}
                  </div>
                  {day.data.roll_calls.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      {t("monthly.noRollCalls")}
                    </p>
                  ) : (
                    <ul className="divide-y rounded-lg border">
                      {day.data.roll_calls.map((rc) => {
                        const onList = !!student && rc.key in student.marks;
                        const status = student?.marks[rc.key] ?? null;
                        return (
                          <li key={rc.key} className="flex flex-col gap-2 px-4 py-3">
                            <div className="flex items-start justify-between gap-3">
                              <span className="min-w-0">
                                <span className="block font-medium">
                                  {rollCallTitle(t, rc, locale)}
                                </span>
                                <span className="text-muted-foreground block text-xs">
                                  {[
                                    rollCallSubject(rc, locale),
                                    t(`register.status.${rc.status}`),
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </span>
                              </span>
                              {!onList ? (
                                <span className="text-muted-foreground text-xs">
                                  {t("monthly.notOnList")}
                                </span>
                              ) : status ? (
                                <StatusBadge tone={recordTone[status]} dot>
                                  {t(`register.statuses.${status}`)}
                                </StatusBadge>
                              ) : (
                                <StatusBadge tone={rollCallTone.not_taken}>
                                  {t("monthly.cellStatus.not_taken")}
                                </StatusBadge>
                              )}
                            </div>
                            {canCorrect && (
                              <Button asChild variant="outline" size="sm" className="w-fit">
                                <Link
                                  to="/attendance/roll-calls/$key"
                                  params={{ key: rc.key }}
                                >
                                  <IconExternalLink className="size-4" aria-hidden />
                                  {t("monthly.openRollCall")}
                                </Link>
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {canCorrect && day.data.roll_calls.length > 0 && (
                    <p className="text-muted-foreground text-xs">
                      {t("monthly.correctHint")}
                    </p>
                  )}
                </>
              )}
            </QueryState>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
