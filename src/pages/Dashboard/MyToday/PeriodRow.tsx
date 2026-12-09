import { IconChevronRight, IconDoor } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { subjectName, type TodayPeriod } from "./utils";

type PeriodRowProps = {
  period: TodayPeriod;
  /** Class level id of the period's (first) section; no link without it. */
  classId: string | undefined;
  state: "past" | "current" | "next" | "later";
};

/** One period in the day list. The whole row opens the class page. */
export function PeriodRow({ period, classId, state }: PeriodRowProps) {
  const { entry, kind } = period;
  const muted = kind === "covered" || kind === "cancelled" || state === "past";
  const body = (
    <>
      <div className="w-24 shrink-0 tabular-nums">
        <p className={cn("text-sm font-medium", kind === "cancelled" && "line-through")}>
          {entry.starts_at}–{entry.ends_at}
        </p>
        <p className="text-muted-foreground text-xs">{entry.period_label}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", kind === "cancelled" && "line-through")}>
          {subjectName(entry)}
          {entry.group_label ? ` · ${entry.group_label}` : ""}
        </p>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
          <span>{period.sectionLabels.join(" + ")}</span>
          {entry.room && (
            <span className="inline-flex items-center gap-1">
              <IconDoor className="size-3.5 shrink-0" aria-hidden />
              {entry.room.name}
            </span>
          )}
        </p>
        {period.changeNote && (
          <p className="text-muted-foreground mt-1 text-xs italic">“{period.changeNote}”</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        {kind === "covered" && (
          <StatusBadge tone="neutral">
            Covered by {period.otherTeacher ?? "another teacher"}
          </StatusBadge>
        )}
        {kind === "cancelled" && <StatusBadge tone="danger">Cancelled</StatusBadge>}
        {kind === "cover" && (
          <StatusBadge tone="purple">
            Cover{period.otherTeacher ? ` for ${period.otherTeacher}` : ""}
          </StatusBadge>
        )}
        {state === "current" && (
          <StatusBadge tone="success" dot>
            Now
          </StatusBadge>
        )}
        {state === "next" && <StatusBadge tone="brand">Next</StatusBadge>}
        {classId && <IconChevronRight className="text-muted-foreground size-4" aria-hidden />}
      </div>
    </>
  );
  const className = cn(
    "flex items-center gap-3 px-4 py-3 sm:px-5",
    muted && "opacity-60",
    state === "current" && "bg-muted/60",
    classId && "hover:bg-muted/50 focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]"
  );

  return classId ? (
    <Link
      to="/classes/$classId"
      params={{ classId }}
      search={{ section: entry.class_section_id }}
      className={className}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
