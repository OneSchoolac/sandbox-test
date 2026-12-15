import type {
  FamilyChildCard,
  FamilyIdentity,
  Trend,
} from "@/api/services/familyService";
import { Skeleton } from "@/components/common/skeleton";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { useContent } from "@/i18n/content";
import {
  formatCount,
  formatDateIn,
  formatGpa,
  localizedDigits,
} from "@/i18n/format";
import { initialsOf } from "@/lib/identity";
import { toneDotClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  IconAlertCircle,
  IconArrowDownRight,
  IconArrowRight,
  IconArrowUpRight,
  IconCalendarEvent,
  IconChartBar,
  IconClock,
  IconStar,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { childStripe, childTone } from "../data";

const TREND_ICON = {
  up: IconArrowUpRight,
  down: IconArrowDownRight,
  same: IconArrowRight,
};

/** A decline is a neutral muted arrow with no copy alarm (FD-S-11). */
function TrendArrow({ trend }: { trend: Trend }) {
  const { t } = useTranslation("family");
  const Icon = TREND_ICON[trend];
  return (
    <span
      className={cn(
        "inline-flex items-center",
        trend === "up" ? toneTextClass.success : "text-muted-foreground"
      )}
    >
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{t(`children.trend.${trend}`)}</span>
    </span>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[1.25rem_1fr] gap-x-2 gap-y-0.5">
      <Icon className="text-muted-foreground mt-0.5 size-4" />
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="col-start-2 min-w-0 text-sm">{children}</dd>
    </div>
  );
}

/** Who the child is: avatar or photo in the child's colour, class line. */
export function ChildIdentity({
  child,
  as: Heading = "h2",
}: {
  child: FamilyIdentity;
  as?: "h1" | "h2";
}) {
  const tone =
    child.color_index === undefined ? "brand" : childTone(child.color_index);
  const { t } = useTranslation("family");
  const pick = useContent();
  const name = pick(child.name, child.name_bn);
  const placement = [
    pick(child.class, child.class_bn),
    child.section,
    child.roll === null
      ? null
      : t("children.roll", { roll: formatCount(child.roll) }),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex min-w-0 items-center gap-3">
      {child.photo_url ? (
        <img
          src={child.photo_url}
          alt=""
          loading="lazy"
          className="size-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <InitialsAvatar
          initials={initialsOf(child.name)}
          tone={tone}
          className="size-10"
        />
      )}
      <div className="min-w-0">
        <Heading className="flex items-center gap-1.5 truncate text-base font-semibold">
          <span
            className={cn("size-2 shrink-0 rounded-full", toneDotClass[tone])}
            aria-hidden
          />
          <span className="truncate">{name}</span>
        </Heading>
        {placement && (
          <p className="text-muted-foreground truncate text-xs">{placement}</p>
        )}
      </div>
    </div>
  );
}

/** Today → Needs attention (hidden when empty) → Latest → Next (FD-G-05…12). */
export function ChildSummary({ child }: { child: FamilyChildCard }) {
  const { t } = useTranslation("family");
  const pick = useContent();
  const next = child.today.next_class;
  const exam = child.attention.next_exam;
  const notices = child.attention.new_notices;
  const latest = child.latest_result;
  const event = child.next_event;
  return (
    <dl className="grid gap-3">
      <Row icon={IconClock} label={t("children.today")}>
        {next
          ? t("children.nextClass", {
              subject: pick(next.subject, next.subject_bn),
              time: localizedDigits(next.starts_at),
            })
          : t("children.noMoreClasses")}
      </Row>
      {(exam || notices > 0) && (
        <Row icon={IconAlertCircle} label={t("children.attention")}>
          <ul className="grid gap-0.5">
            {exam && (
              <li>
                {exam.days_left === 0
                  ? t("children.examToday", {
                      name: pick(exam.name, exam.name_bn),
                    })
                  : t("children.examIn", {
                      name: pick(exam.name, exam.name_bn),
                      count: exam.days_left,
                      n: formatCount(exam.days_left),
                    })}
              </li>
            )}
            {notices > 0 && (
              <li>
                {t("children.newNotices", {
                  count: notices,
                  n: formatCount(notices),
                })}
              </li>
            )}
          </ul>
        </Row>
      )}
      <Row icon={IconChartBar} label={t("children.latest")}>
        {latest ? (
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="truncate">
              {pick(latest.exam_name, latest.exam_name_bn)}
            </span>
            <span className="font-semibold tabular-nums">
              {latest.gpa !== null
                ? t("children.gpa", { gpa: formatGpa(Number(latest.gpa)) })
                : latest.grade
                  ? t("children.grade", { grade: latest.grade })
                  : t(`children.outcome.${latest.outcome}`)}
            </span>
            {latest.trend && <TrendArrow trend={latest.trend} />}
          </span>
        ) : null}
        {latest && child.milestones_today > 0 && (
          <span
            className={cn(
              "mt-0.5 flex items-center gap-1 text-xs font-medium",
              toneTextClass.warning
            )}
          >
            <IconStar className="size-3.5" aria-hidden />
            {t("children.newMilestones", {
              count: child.milestones_today,
              n: formatCount(child.milestones_today),
            })}
          </span>
        )}
        {!latest && (
          <span className="text-muted-foreground">
            {t("children.noResults")}
          </span>
        )}
      </Row>
      {event && (
        <Row icon={IconCalendarEvent} label={t("children.next")}>
          {pick(event.title, event.title_bn)} ·{" "}
          {formatDateIn(event.date, "d MMM")}
          <span className="sr-only"> ({t(`children.kind.${event.kind}`)})</span>
        </Row>
      )}
    </dl>
  );
}

/** One child on "All children": tap to open the child's view. */
export function ChildCard({ child }: { child: FamilyChildCard }) {
  const { t } = useTranslation("family");
  const pick = useContent();
  return (
    <Link
      to="/children/$studentId"
      params={{ studentId: child.id }}
      aria-label={t("children.open", { name: pick(child.name, child.name_bn) })}
      className={cn(
        "bg-card hover:border-ring/60 focus-visible:ring-ring grid gap-4 rounded-xl border border-l-4 p-4 shadow-xs transition-colors focus-visible:ring-2 focus-visible:outline-none",
        childStripe(child.color_index)
      )}
    >
      <ChildIdentity child={child} />
      <ChildSummary child={child} />
    </Link>
  );
}

/** Loading: the card's final shape (FD-B-08). */
export function ChildCardSkeleton() {
  return (
    <div className="bg-card grid gap-4 rounded-xl border border-l-4 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="grid gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-1.5 pl-7">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-44" />
        </div>
      ))}
    </div>
  );
}
