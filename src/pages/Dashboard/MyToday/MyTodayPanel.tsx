import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { IconCalendarWeek, IconPlayerPause, IconUsersGroup } from "@tabler/icons-react";
import { useCurrentYear, useSections } from "@/api/hooks/useSchool";
import type { RollCallsToday } from "@/api/services/attendanceService";
import type { ApiWeek } from "@/api/services/routineService";
import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";
import { QueryState } from "@/components/QueryState";
import { PeriodRow } from "./PeriodRow";
import { QuoteCard } from "./QuoteCard";
import { RollCallsDue } from "./RollCallsDue";
import { quoteFor } from "./quotes";
import {
  buildDay,
  closedDay,
  dayState,
  formatDay,
  nextClass,
  schoolNow,
  subjectName,
  type TodayPeriod,
} from "./utils";

type MyTodayPanelProps = {
  week: UseQueryResult<ApiWeek>;
  now: Date;
  paused: boolean;
  onResume: () => void;
  /** Today's roll calls when the teacher records attendance (#53). */
  rollCalls?: RollCallsToday;
};

/** Hackathon card 1 · My Today: today's periods, cover, and what's next. */
export function MyTodayPanel({ week, now, paused, onResume, rollCalls }: MyTodayPanelProps) {
  const { can } = useAuth();
  const { t } = useTranslation("resultPolicy");
  const { year } = useCurrentYear();
  const sections = useSections(year?.id, !!year);
  const classOf = new Map(
    (sections.data?.items ?? []).map((section) => [section.id, section.class_level_id])
  );
  const today = schoolNow(now);
  // A teacher without a teacher profile gets 404: that's "no routine", not an error.
  const noProfile = week.isError && isApiError(week.error) && week.error.status === 404;

  return (
    <section className="bg-card rounded-xl border" aria-labelledby="my-today">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 id="my-today" className="font-semibold">
            Today
          </h2>
          <p className="text-muted-foreground mt-0.5 text-sm">{formatDay(today.date)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {paused && (
            <Button variant="ghost" size="sm" onClick={onResume}>
              <IconPlayerPause />
              Updates paused · Resume
            </Button>
          )}
          {can("marks:class_test") && <Button variant="outline" size="sm" asChild><Link to="/marks-entry" hash="class-tests">{t("classTests.newTest")}</Link></Button>}
          <Button variant="outline" size="sm" asChild>
            <Link to="/routines">
              <IconCalendarWeek />
              My week
            </Link>
          </Button>
        </div>
      </div>

      <RollCallsDue today={rollCalls} />

      {noProfile ? (
        <NoRoutine />
      ) : (
        <QueryState query={week} label="today's classes" loadingClassName="h-48">
          {week.data && <Day week={week.data} today={today} classOf={classOf} />}
        </QueryState>
      )}
    </section>
  );
}

function Day({
  week,
  today,
  classOf,
}: {
  week: ApiWeek;
  today: ReturnType<typeof schoolNow>;
  classOf: Map<string, string>;
}) {
  if (!week.entries.length && !week.changes.length) return <NoRoutine />;

  const periods = buildDay(week, today.date);
  const { current, next, done } = dayState(periods, today.minutes);
  const stateOf = (p: TodayPeriod) =>
    p === current ? "current" : p === next ? "next" : p.endsAt <= today.minutes ? "past" : "later";

  return (
    <div className="grid gap-0">
      <div className="p-4 sm:p-5">
        {done ? (
          <Closing week={week} date={today.date} hadClasses={periods.length > 0} />
        ) : (
          <Headline period={(current ?? next)!} isNow={!!current} minutes={today.minutes} />
        )}
      </div>
      {periods.length > 0 && (
        <ul className="divide-y border-t" aria-label="Today's periods">
          {periods.map((period) => (
            <li key={period.key}>
              <PeriodRow
                period={period}
                classId={classOf.get(period.entry.class_section_id)}
                state={stateOf(period)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Headline({ period, isNow, minutes }: { period: TodayPeriod; isNow: boolean; minutes: number }) {
  const wait = period.startsAt - minutes;
  const when = isNow
    ? `Until ${period.entry.ends_at}`
    : wait < 60
      ? `In ${wait} min · ${period.entry.starts_at}`
      : `At ${period.entry.starts_at}`;
  return (
    <div>
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {isNow ? "Teaching now" : "Next class"}
      </p>
      <p className="mt-1 text-xl font-semibold tracking-tight">
        {subjectName(period.entry)} · {period.sectionLabels.join(" + ")}
      </p>
      <p className="text-muted-foreground mt-0.5 text-sm">
        {when}
        {period.entry.room ? ` · ${period.entry.room.name}` : ""}
        {period.kind === "cover" && period.otherTeacher ? ` · covering for ${period.otherTeacher}` : ""}
      </p>
    </div>
  );
}

/** After the last period, or on a day without classes. */
function Closing({ week, date, hadClasses }: { week: ApiWeek; date: string; hadClasses: boolean }) {
  const upcoming = nextClass(week, date);
  const closed = closedDay(week, date);
  return (
    <div className="grid gap-4">
      <div>
        <p className="font-semibold">
          {hadClasses
            ? "That's a wrap for today."
            : closed?.title
              ? `No classes today · ${closed.title}${closed.tentative ? " (tentative)" : ""}`
              : "No classes today."}
        </p>
        <p className="text-muted-foreground mt-0.5 text-sm">
          {upcoming
            ? `${upcoming.isTomorrow ? "Tomorrow" : formatDay(upcoming.date)}: ${subjectName(upcoming.period.entry)} · ${upcoming.period.sectionLabels.join(" + ")} at ${upcoming.period.entry.starts_at}${upcoming.period.entry.room ? ` · ${upcoming.period.entry.room.name}` : ""}`
            : "No classes in your routine for the next two weeks."}
        </p>
      </div>
      <QuoteCard quote={quoteFor(date)} />
    </div>
  );
}

function NoRoutine() {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center">
      <p className="font-medium">Your routine isn't published yet.</p>
      <p className="text-muted-foreground max-w-sm text-sm">
        Your periods will show here once the school publishes the class routine. Meanwhile, your
        classes and subjects are in My classes.
      </p>
      <Button variant="outline" size="sm" asChild>
        <Link to="/my-classes">
          <IconUsersGroup />
          My classes
        </Link>
      </Button>
    </div>
  );
}
