import {
  eachMonthOfInterval,
  format,
  getDaysInMonth,
  getDay,
  parseISO,
} from "date-fns";
import { altMonthLabel } from "@/lib/dates";
import type {
  ApiCalendarEntry,
  CalendarExam,
  ResolvedDay,
} from "@/api/services/calendarService";
import { toneClass, toneRingClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { dayLook } from "../utils";

/** Saturday-first, like the routine sheet. */
const WEEK_HEAD = ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"];

type YearGridProps = {
  startsOn: string;
  endsOn: string;
  days: Map<string, ResolvedDay>;
  entries: Map<string, ApiCalendarEntry>;
  exams: CalendarExam[];
  selected: string | undefined;
  onSelect: (date: string) => void;
};

export type MiniMonthProps = Omit<YearGridProps, "startsOn" | "endsOn"> & { month: Date };

/** Twelve (or however many) mini-months of the session. */
export function YearGrid({ startsOn, endsOn, days, entries, exams, selected, onSelect }: YearGridProps) {
  const months = eachMonthOfInterval({ start: parseISO(startsOn), end: parseISO(endsOn) });
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 @lg:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-4">
        {months.map((month) => (
          <MiniMonth
            key={month.toISOString()}
            month={month}
            days={days}
            entries={entries}
            exams={exams}
            selected={selected}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

export function MiniMonth({
  month,
  days,
  entries,
  exams,
  selected,
  onSelect,
}: MiniMonthProps) {
  const lead = (getDay(month) + 1) % 7; // Saturday = 0
  const count = getDaysInMonth(month);
  const prefix = format(month, "yyyy-MM-");
  const alt = altMonthLabel(month, new Date(month.getFullYear(), month.getMonth(), count));
  return (
    <section aria-label={format(month, "MMMM yyyy")}>
      <h3 className="mb-2 text-sm font-semibold">
        {format(month, "MMMM yyyy")}
        {alt && <span className="text-muted-foreground block text-xs font-normal">{alt}</span>}
      </h3>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEK_HEAD.map((head) => (
          <span key={head} className="text-muted-foreground pb-1 text-xs font-medium" aria-hidden>
            {head}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} aria-hidden />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = `${prefix}${String(i + 1).padStart(2, "0")}`;
          const day = days.get(date);
          if (!day) {
            return (
              <span key={date} className="text-muted-foreground/40 py-1 text-xs tabular-nums">
                {i + 1}
              </span>
            );
          }
          const look = dayLook(day, entries, exams);
          return (
            <button
              key={date}
              type="button"
              disabled={!day.in_year}
              onClick={() => onSelect(date)}
              aria-pressed={selected === date}
              aria-label={`${format(parseISO(date), "d MMMM, EEEE")}, ${look.label}${day.tentative ? ", tentative" : ""}`}
              className={cn(
                "hover:ring-ring/60 focus-visible:ring-ring flex h-10 flex-col items-center justify-center rounded-md border border-transparent text-xs leading-none tabular-nums outline-none hover:ring-1 focus-visible:ring-2 disabled:pointer-events-none",
                look.className,
                day.tentative && "border-muted-foreground/60 border-dashed",
                selected === date && cn("ring-2", toneRingClass.brand)
              )}
            >
              <span className="font-medium">{i + 1}</span>
              <span className="mt-0.5 h-3 opacity-80" aria-hidden>
                {look.letter}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const LEGEND: { letter: string; label: string; className: string; dashed?: boolean }[] = [
  { letter: "w", label: "Weekend", className: "bg-muted text-muted-foreground" },
  { letter: "H", label: "Holiday / vacation", className: toneClass.warning },
  { letter: "C", label: "Closure", className: toneClass.danger },
  { letter: "½", label: "Short day", className: toneClass.brand },
  { letter: "S", label: "Staff only", className: toneClass.brand },
  { letter: "M", label: "Make-up day", className: toneClass.success },
  { letter: "E", label: "Exam", className: toneClass.purple },
  { letter: "•", label: "Event / deadline", className: "" },
  { letter: "~", label: "Tentative", className: "", dashed: true },
];

export function GridLegend() {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-2 text-xs" aria-label="Legend">
      {LEGEND.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded border border-transparent font-medium",
              item.className,
              item.dashed && "border-muted-foreground/60 border-dashed"
            )}
            aria-hidden
          >
            {item.letter === "~" ? "" : item.letter}
          </span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
