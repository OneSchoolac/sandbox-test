import { IconClipboardCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useMyAttendanceLive } from "@/api/hooks/useAttendance";
import type { LiveState } from "@/api/services/attendanceService";
import { LiveRollCallRow } from "@/components/Attendance/live/LiveRollCallRow";
import { LiveStatus } from "@/components/Attendance/live/LiveStatus";
import { liveTone, teacherName } from "@/components/Attendance/live/live";
import { useLivePanel } from "@/components/Attendance/live/useLivePanel";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount, formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";

const CHIPS: LiveState[] = ["now", "overdue", "upcoming", "done", "due"];

/**
 * Teacher home: today's roll calls by the bell with their live state
 * (including periods the teacher covers), their own periods someone else
 * covers, and earlier days never taken (the admin fills those in).
 */
export function AttendanceLivePanel() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const query = useMyAttendanceLive();
  const live = useLivePanel(query);
  const data = query.data;

  return (
    <section className="bg-card rounded-xl border">
      <header className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconClipboardCheck className="size-5" aria-hidden />
            {t("live.myTitle")}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("live.myDescription")}
          </p>
        </div>
        <LiveStatus
          updatedAt={query.dataUpdatedAt}
          seconds={live.seconds}
          paused={live.paused}
          fetching={query.isFetching}
          onRefresh={() => void query.refetch()}
          onResume={live.resume}
        />
      </header>
      <QueryState
        query={query}
        label={t("live.loadLabel")}
        className="m-4 w-auto"
      >
        {data && (
          <div className="grid gap-4 p-4 sm:p-5">
            {data.counts.total > 0 && (
              <div className="flex flex-wrap gap-2">
                {CHIPS.filter((state) => data.counts[state] > 0).map(
                  (state) => (
                    <StatusBadge key={state} tone={liveTone[state]} dot>
                      {t(`live.counts.${state}`)} ·{" "}
                      {formatCount(data.counts[state], locale)}
                    </StatusBadge>
                  )
                )}
              </div>
            )}
            {data.items.length ? (
              <ul className="divide-border divide-y rounded-lg border">
                {data.items.map((item) => (
                  <LiveRollCallRow key={item.key} item={item} />
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t("live.nothingToday")}
              </p>
            )}

            {data.covered_by_others.length > 0 && (
              <div className="grid gap-2">
                <h3 className="text-sm font-semibold">
                  {t("live.coveredTitle")}
                </h3>
                <ul className="divide-border bg-muted/30 divide-y rounded-lg border">
                  {data.covered_by_others.map((item) => (
                    <LiveRollCallRow
                      key={item.key}
                      item={item}
                      linked={false}
                      note={
                        item.teacher
                          ? t("live.coveredBy", {
                              name: teacherName(item.teacher, locale),
                            })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              </div>
            )}

            {data.backlog.length > 0 && (
              <div className="grid gap-2">
                <h3 className="text-sm font-semibold">
                  {t("live.backlogTitle")}
                </h3>
                <p className="text-muted-foreground text-xs">
                  {t("live.myBacklogHint", {
                    n: formatCount(data.backlog_days, locale),
                  })}
                </p>
                {data.backlog.map((day) => (
                  <div key={day.date} className="grid gap-1">
                    <p className="text-muted-foreground text-xs font-medium">
                      {formatDateIn(day.date, "EEEE, d MMM", locale)}
                    </p>
                    <ul className="divide-border divide-y rounded-lg border">
                      {day.items.map((item) => (
                        <LiveRollCallRow
                          key={item.key}
                          item={item}
                          linked={false}
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </QueryState>
    </section>
  );
}
