import { IconPlus } from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { altDates, formatDay } from "@/lib/dates";
import type {
  ApiCalendarEntry,
  CalendarExam,
  ResolvedDay,
} from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRange } from "@/pages/Academic/shared/calendar/utils";
import { EntryList } from "./EntryList";

const effectText: Record<ResolvedDay["effect"], string> = {
  open: "School day",
  short: "School day · special timings",
  staff_only: "Staff only · students off",
  closed: "No school",
};

type DayPanelProps = {
  day: ResolvedDay | undefined;
  entries: ApiCalendarEntry[];
  exams: CalendarExam[];
  /** Admin only, year not closed. */
  onEdit?: (entry: ApiCalendarEntry) => void;
  onAdd?: (date: string) => void;
  /** The term the day falls in, if the year has terms. */
  term?: string;
};

/** What one clicked day is, and why. */
export function DayPanel({ day, entries, exams, onEdit, onAdd, term }: DayPanelProps) {
  if (!day) {
    return (
      <Card className="text-muted-foreground gap-0 p-5 text-sm shadow-xs">
        Pick a day to see why it is open or closed.
      </Card>
    );
  }
  const alt = altDates(day.date);
  const reason = day.weekend && !entries.some((e) => e.day_effect !== "none") ? " (weekend)" : "";
  return (
    <Card className="gap-3 p-5 shadow-xs" aria-live="polite">
      <div>
        <h2 className="text-base font-semibold">
          {format(parseISO(day.date), "EEEE")}, {formatDay(day.date)}
        </h2>
        {alt.length > 0 && <p className="text-muted-foreground text-sm">{alt.join(" · ")}</p>}
        {term && <p className="text-muted-foreground text-sm">{term}</p>}
        <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-sm">
          {effectText[day.effect]}
          {reason}
          {day.tentative && (
            <StatusBadge tone="neutral" className="border-muted-foreground/50 border-dashed">
              Tentative
            </StatusBadge>
          )}
        </p>
      </div>
      <EntryList
        entries={entries}
        onEdit={onEdit}
        empty="Nothing planned on this day."
        className="border-t"
      />
      {exams.length > 0 && (
        <ul className="grid gap-1 border-t pt-3 text-sm">
          {exams.map((exam) => (
            <li key={exam.id} className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="purple">Exam</StatusBadge>
              <span className="font-medium">{exam.name}</span>
              <span className="text-muted-foreground tabular-nums">
                {formatRange(exam.starts_on, exam.ends_on)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {onAdd && day.in_year && (
        <Button variant="outline" onClick={() => onAdd(day.date)}>
          <IconPlus />
          Add entry on this day
        </Button>
      )}
    </Card>
  );
}
