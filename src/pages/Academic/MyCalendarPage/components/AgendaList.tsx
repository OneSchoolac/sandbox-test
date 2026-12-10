import { format, parseISO } from "date-fns";
import type { ApiCalendarEntry, CalendarExam } from "@/api/services/calendarService";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRange, kindMeta } from "@/pages/Academic/shared/calendar/utils";

type AgendaListProps = {
  entries: ApiCalendarEntry[];
  exams: CalendarExam[];
  onSelect: (date: string) => void;
};

type Item = {
  key: string;
  starts_on: string;
  ends_on: string;
  title: string;
  chip: React.ReactNode;
  tentative: boolean;
};

/** The month's entries and exams in date order; a row jumps to its first day. */
export function AgendaList({ entries, exams, onSelect }: AgendaListProps) {
  const items: Item[] = [
    ...entries.map((e) => ({
      key: e.id,
      starts_on: e.starts_on,
      ends_on: e.ends_on,
      title: e.title,
      tentative: e.is_tentative,
      chip: <StatusBadge tone={kindMeta[e.kind].tone}>{kindMeta[e.kind].label}</StatusBadge>,
    })),
    ...exams.map((x) => ({
      key: `exam-${x.id}`,
      starts_on: x.starts_on,
      ends_on: x.ends_on,
      title: x.name,
      tentative: false,
      chip: <StatusBadge tone="purple">Exam</StatusBadge>,
    })),
  ].sort((a, b) => a.starts_on.localeCompare(b.starts_on) || a.title.localeCompare(b.title));

  if (!items.length) {
    return <p className="text-muted-foreground py-6 text-center text-sm">Nothing planned this month.</p>;
  }
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.key}>
          <button
            type="button"
            onClick={() => onSelect(item.starts_on)}
            className="hover:bg-accent focus-visible:ring-ring flex w-full items-start gap-3 rounded-md px-1 py-3 text-left outline-none focus-visible:ring-2"
          >
            <time
              dateTime={item.starts_on}
              className="bg-muted flex w-11 shrink-0 flex-col items-center rounded-md py-1 leading-none"
            >
              <span className="font-bold tabular-nums">{format(parseISO(item.starts_on), "d")}</span>
              <span className="text-muted-foreground mt-0.5 text-[10px] uppercase">
                {format(parseISO(item.starts_on), "EEE")}
              </span>
            </time>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{item.title}</span>
              <span className="text-muted-foreground block text-sm tabular-nums">
                {formatRange(item.starts_on, item.ends_on)}
                {item.tentative ? " · Tentative" : ""}
              </span>
            </span>
            {item.chip}
          </button>
        </li>
      ))}
    </ul>
  );
}
