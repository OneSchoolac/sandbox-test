import { Link } from "@tanstack/react-router";
import { IconClipboardCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAttendanceLive } from "@/api/hooks/useAttendance";
import type { LiveRollCall, LiveState } from "@/api/services/attendanceService";
import { LiveRollCallRow } from "@/components/Attendance/live/LiveRollCallRow";
import { LiveStatus } from "@/components/Attendance/live/LiveStatus";
import { liveTone } from "@/components/Attendance/live/live";
import { useLivePanel } from "@/components/Attendance/live/useLivePanel";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";
import { formatCount, formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

const COUNT_ORDER: LiveState[] = ["now", "overdue", "upcoming", "done", "due"];
const LIST_LIMIT = 6;
const BACKLOG_LIMIT = 8;

/**
 * Admin home: where today's roll calls stand by the bell (running now,
 * overdue, coming up, taken) and earlier school days never taken, with a
 * link to fill each in. Polls at the Owner's interval while the tab is in use.
 */
export function AttendanceLiveCard() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const query = useAttendanceLive();
  const live = useLivePanel(query);
  const data = query.data;
  const now = data?.items.filter((item) => item.state === "now") ?? [];
  const overdue = data?.items.filter((item) => item.state === "overdue") ?? [];
  const due = data?.items.filter((item) => item.state === "due") ?? [];
  const upcoming =
    data?.items.filter((item) => item.state === "upcoming").slice(0, 3) ?? [];
  let backlogRows = 0;

  return (
    <section className="bg-card rounded-xl border shadow-xs">
      <header className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconClipboardCheck className="size-5" aria-hidden />
            {t("live.title")}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("live.description")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <LiveStatus
            updatedAt={query.dataUpdatedAt}
            seconds={live.seconds}
            paused={live.paused}
            fetching={query.isFetching}
            onRefresh={() => void query.refetch()}
            onResume={live.resume}
          />
          <Button variant="outline" size="sm" asChild>
            <Link to="/attendance">{t("live.openToday")}</Link>
          </Button>
        </div>
      </header>
      <QueryState
        query={query}
        label={t("live.loadLabel")}
        className="m-4 w-auto"
      >
        {data && (
          <div className="grid gap-4 p-4 sm:p-5">
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {COUNT_ORDER.map((state) => (
                <div
                  key={state}
                  className={cn(
                    "rounded-lg border px-3 py-2",
                    state === "overdue" &&
                      data.counts.overdue > 0 &&
                      "border-destructive/40"
                  )}
                >
                  <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        toneDotClass[liveTone[state]]
                      )}
                      aria-hidden
                    />
                    {t(`live.counts.${state}`)}
                  </dt>
                  <dd className="text-xl font-semibold tabular-nums">
                    {formatCount(data.counts[state], locale)}
                  </dd>
                </div>
              ))}
            </dl>

            {data.counts.total === 0 && data.backlog.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {t("live.nothingToday")}
              </p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="grid content-start gap-4">
                  <LiveList
                    title={t("live.nowTitle")}
                    empty={t("live.nowEmpty")}
                    items={now}
                  />
                  <LiveList
                    title={t("live.overdueTitle")}
                    hint={t("live.overdueHint")}
                    empty={t("live.overdueEmpty")}
                    items={overdue}
                  />
                  {due.length > 0 && (
                    <LiveList
                      title={t("live.dueTitle")}
                      hint={t("live.dueHint")}
                      items={due}
                    />
                  )}
                  {upcoming.length > 0 && (
                    <LiveList
                      title={t("live.upcomingTitle")}
                      items={upcoming}
                    />
                  )}
                </div>
                <div className="grid content-start gap-2">
                  <h3 className="text-sm font-semibold">
                    {t("live.backlogTitle")}{" "}
                    <span className="text-muted-foreground font-normal">
                      ({formatCount(data.backlog_count, locale)})
                    </span>
                  </h3>
                  <p className="text-muted-foreground text-xs">
                    {data.backlog.length
                      ? t("live.backlogHint", {
                          n: formatCount(data.backlog_days, locale),
                        })
                      : t("live.backlogEmpty", {
                          n: formatCount(data.backlog_days, locale),
                        })}
                  </p>
                  {data.backlog.map((day) => {
                    const room = BACKLOG_LIMIT - backlogRows;
                    if (room <= 0) return null;
                    const shown = day.items.slice(0, room);
                    backlogRows += shown.length;
                    return (
                      <div key={day.date} className="grid gap-1">
                        <Link
                          to="/attendance"
                          search={{ date: day.date }}
                          className="text-muted-foreground hover:text-foreground text-xs font-medium underline-offset-4 hover:underline"
                        >
                          {formatDateIn(day.date, "EEEE, d MMM", locale)}
                        </Link>
                        <ul className="divide-border divide-y rounded-lg border">
                          {shown.map((item) => (
                            <LiveRollCallRow
                              key={item.key}
                              item={item}
                              withTeacher
                            />
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                  {data.backlog_count > BACKLOG_LIMIT && (
                    <Button
                      variant="link"
                      size="sm"
                      className="justify-self-start px-0"
                      asChild
                    >
                      <Link
                        to="/attendance/monthly"
                        search={{ section: undefined, month: undefined }}
                      >
                        {t("live.moreInMonthly", {
                          n: formatCount(
                            data.backlog_count - BACKLOG_LIMIT,
                            locale
                          ),
                        })}
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </QueryState>
    </section>
  );
}

function LiveList({
  title,
  hint,
  empty,
  items,
}: {
  title: string;
  hint?: string;
  empty?: string;
  items: LiveRollCall[];
}) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const shown = items.slice(0, LIST_LIMIT);
  return (
    <div className="grid gap-2">
      <h3 className="text-sm font-semibold">
        {title}{" "}
        <span className="text-muted-foreground font-normal">
          ({formatCount(items.length, locale)})
        </span>
      </h3>
      {hint && items.length > 0 && (
        <p className="text-muted-foreground text-xs">{hint}</p>
      )}
      {items.length === 0 ? (
        empty && <p className="text-muted-foreground text-sm">{empty}</p>
      ) : (
        <ul className="divide-border divide-y rounded-lg border">
          {shown.map((item) => (
            <LiveRollCallRow key={item.key} item={item} withTeacher />
          ))}
        </ul>
      )}
      {items.length > LIST_LIMIT && (
        <Button
          variant="link"
          size="sm"
          className="justify-self-start px-0"
          asChild
        >
          <Link to="/attendance">
            {t("live.openToday")} (+
            {formatCount(items.length - LIST_LIMIT, locale)})
          </Link>
        </Button>
      )}
    </div>
  );
}
