import type { Period, StudentOverview } from "@/api/services/familyService";
import { Skeleton } from "@/components/common/skeleton";
import { familyItems } from "@/components/Layout/consoles/family";
import { useContent } from "@/i18n/content";
import { formatCount, formatDateIn, localizedDigits } from "@/i18n/format";
import { cn } from "@/lib/utils";
import {
  IconCalendarEvent,
  IconClock,
  IconMessageCircle,
  IconSpeakerphone,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { SHORTCUTS } from "../FamilyHomePage/data";
import { MilestonesSection, ProgressSection } from "./Progress";
import { Section } from "./Section";

function usePeriod() {
  const pick = useContent();
  return (p: Period) => ({
    subject: pick(p.subject, p.subject_bn),
    time: localizedDigits(p.starts_at),
  });
}

/** Today: now (n of total), next, periods left; or "day done" plus the next
 * school day's first class (FD-S-03/04). */
function Today({ today }: { today: StudentOverview["today"] }) {
  const { t } = useTranslation("family");
  const period = usePeriod();
  const nextDay = today.next_day && (
    <p className="text-muted-foreground text-sm">
      {t("overview.nextDay", {
        day: formatDateIn(today.next_day.date, "EEEE"),
        ...period(today.next_day.first),
      })}
    </p>
  );
  if (!today.school_day || today.day_done) {
    return (
      <>
        <p className="font-semibold">
          {today.day_done
            ? t("overview.dayDone")
            : t("overview.noClassesToday")}
        </p>
        {nextDay}
      </>
    );
  }
  return (
    <div className="grid gap-1">
      {today.current ? (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-semibold">
            {t("overview.now", { subject: period(today.current).subject })}
          </span>
          <span className="text-muted-foreground text-sm tabular-nums">
            {t("overview.nowOf", {
              index: localizedDigits(String(today.current_index)),
              total: localizedDigits(String(today.total)),
            })}
          </span>
        </p>
      ) : (
        <p className="text-lg font-semibold">
          {today.next && today.periods_left < today.total
            ? t("overview.break")
            : t("overview.next", period(today.next!))}
        </p>
      )}
      {today.next && (today.current || today.periods_left < today.total) && (
        <p className="text-sm">{t("overview.next", period(today.next))}</p>
      )}
      <p className="text-muted-foreground text-sm">
        {t("overview.periodsLeft", {
          count: today.periods_left,
          n: formatCount(today.periods_left),
        })}
      </p>
    </div>
  );
}

/** Greeting (student) → Today → Upcoming → Progress → Milestones → Notices;
 * teacher notes for guardians; links. From 1280px two columns: Today,
 * Upcoming and Notices left, Progress and Milestones right (ux.md). */
export function OverviewSections({ data }: { data: StudentOverview }) {
  const { t } = useTranslation("family");
  const pick = useContent();
  const up = data.upcoming;
  return (
    <div className="grid gap-4 xl:grid-cols-[3fr_2fr] xl:items-start">
      <div className="grid gap-4">
        <Section id="ov-today" icon={IconClock} title={t("overview.today")}>
          <Today today={data.today} />
        </Section>
        <Section
          id="ov-upcoming"
          icon={IconCalendarEvent}
          title={t("overview.upcoming")}
        >
          {up ? (
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold">
                {pick(up.title, up.title_bn)}
              </span>
              <span className="text-muted-foreground text-sm">
                {formatDateIn(up.date, "d MMM")} ·{" "}
                {up.days_left === 0
                  ? t("overview.todayEvent")
                  : t("overview.inDays", {
                      count: up.days_left,
                      n: formatCount(up.days_left),
                    })}
              </span>
              <span className="sr-only">({t(`children.kind.${up.kind}`)})</span>
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t("overview.nothingUpcoming")}
            </p>
          )}
        </Section>
        <div className="contents xl:hidden">
          <ProgressSection data={data} />
          <MilestonesSection milestones={data.milestones} />
        </div>
        <Section
          id="ov-notices"
          icon={IconSpeakerphone}
          title={t("overview.notices")}
          action={
            <Link
              to="/notices"
              className="text-ring text-sm font-medium hover:underline"
            >
              {t("overview.allNotices")}
            </Link>
          }
        >
          {data.notices.length ? (
            <ul className="divide-y">
              {data.notices.map((n) => (
                <li
                  key={n.id}
                  className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <span className="min-w-0 truncate text-sm">
                    {pick(n.title, n.title_bn)}
                  </span>
                  <time
                    dateTime={n.published_on}
                    className="text-muted-foreground shrink-0 text-xs"
                  >
                    {formatDateIn(n.published_on, "d MMM")}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t("overview.noNotices")}
            </p>
          )}
        </Section>
      </div>
      <div className="grid gap-4">
        <div className="hidden xl:contents">
          <ProgressSection data={data} />
          <MilestonesSection milestones={data.milestones} />
        </div>
        {data.teacher_notes && (
          <Section
            id="ov-notes"
            icon={IconMessageCircle}
            title={t("overview.teacherNotes")}
          >
            {data.teacher_notes.length ? (
              <ul className="grid gap-3">
                {data.teacher_notes.map((n) => (
                  <li key={n.created_at} className="grid gap-0.5">
                    <p className="text-sm whitespace-pre-wrap">{n.body}</p>
                    <time
                      dateTime={n.created_at}
                      className="text-muted-foreground text-xs"
                    >
                      {formatDateIn(n.created_at, "d MMM yyyy")}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t("overview.noTeacherNotes")}
              </p>
            )}
          </Section>
        )}
        <nav aria-label={t("overview.links")}>
          <ul className="grid grid-cols-2 gap-3">
            {SHORTCUTS.map((key) => {
              const item = familyItems[key];
              return (
                <li key={key}>
                  <Link
                    to={item.to}
                    className="bg-card hover:border-ring/60 flex min-h-14 items-center gap-2 rounded-xl border p-3 text-sm font-medium"
                  >
                    <item.icon className="text-quest-deep size-5" />
                    {t(`links.${key}.title`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** Loading: the final layout (FD-B-08). */
export function OverviewSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
      <div className="grid gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "bg-card grid gap-2 rounded-xl border p-4",
              i === 0 && "min-h-32"
            )}
          >
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 content-start gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
