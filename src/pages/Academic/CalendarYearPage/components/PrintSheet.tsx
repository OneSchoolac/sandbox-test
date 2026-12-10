import type { ApiCalendarEntry, ApiTerm, CalendarExam, ResolvedDay } from "@/api/services/calendarService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import { formatRange } from "@/pages/Academic/shared/calendar/utils";
import { EntryList } from "./EntryList";
import { GridLegend, YearGrid } from "./YearGrid";

type PrintSheetProps = {
  school: string;
  year: ApiAcademicYear;
  audienceLabel: string;
  days: Map<string, ResolvedDay>;
  entries: Map<string, ApiCalendarEntry>;
  list: ApiCalendarEntry[];
  exams: CalendarExam[];
  terms?: ApiTerm[];
};

/** What "Print" puts on paper (A4 landscape): the year grid, legend and every entry. Hidden on screen. */
export function PrintSheet({ school, year, audienceLabel, days, entries, list, exams, terms = [] }: PrintSheetProps) {
  return (
    <div data-print-root className="hidden bg-white text-black print:block">
      <header className="mb-4 flex items-end justify-between border-b pb-2">
        <div>
          <p className="text-sm">{school}</p>
          <h1 className="text-xl font-bold">Academic calendar {year.name}</h1>
        </div>
        <p className="text-sm">
          {formatRange(year.starts_on, year.ends_on)} · {year.school_days} school days · {audienceLabel}
          {year.revision ? ` · revision ${year.revision}` : ""}
        </p>
      </header>
      {terms.length > 0 && (
        <p className="mb-3 text-sm">
          {terms.map((t) => `${t.name}: ${formatRange(t.starts_on, t.ends_on)}`).join(" · ")}
        </p>
      )}
      <YearGrid
        startsOn={year.starts_on}
        endsOn={year.ends_on}
        days={days}
        entries={entries}
        exams={exams}
        selected={undefined}
        onSelect={() => undefined}
      />
      <div className="mt-4">
        <GridLegend />
      </div>
      <div className="mt-4 break-before-page">
        <h2 className="text-lg font-semibold">Dates</h2>
        <EntryList entries={list} />
      </div>
    </div>
  );
}
