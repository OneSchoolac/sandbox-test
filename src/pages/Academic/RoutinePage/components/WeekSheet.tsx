import type { ApiWeek } from "@/api/services/routineService";
import { toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  byWeekOrder,
  DAY_NAMES,
  DAY_SHORT,
  entryWhat,
  mergeCombined,
  shortName,
  span,
  subjectTone,
  timeColumns,
} from "../utils";
import { ChangesList } from "./ChangesList";
import { Paper, PaperHeader } from "./Paper";

/**
 * A teacher's or a room's week. Columns are real clock times, not periods,
 * because one teacher can teach in the morning and the day shift.
 */
export function WeekSheet({ school, week }: { school: string; week: ApiWeek }) {
  const entries = mergeCombined(week.entries);
  const columns = timeColumns(entries);
  const days = [...week.weekdays].sort(byWeekOrder);
  const perDay = new Map<number, number>();
  for (const entry of entries)
    perDay.set(entry.weekday, (perDay.get(entry.weekday) ?? 0) + 1);
  const isTeacher = week.of.kind === "teacher";

  return (
    <Paper>
      <PaperHeader
        school={school}
        title={isTeacher ? "Teacher's Routine" : "Room Routine"}
        lines={[
          { label: isTeacher ? "Teacher" : "Room", value: week.of.name },
          ...(week.academic_year
            ? [{ label: "Academic year", value: week.academic_year.name }]
            : []),
          {
            label: "Classes a week",
            value: <span className="tabular-nums">{entries.length}</span>,
          },
        ]}
      />
      {columns.length === 0 ? (
        <p className="text-paper-muted px-6 py-16 text-center italic">
          {isTeacher
            ? "No classes yet in published routines."
            : "No classes use this room yet."}
        </p>
      ) : (
        <div className="overflow-x-auto px-3 pt-4 pb-8 sm:px-6">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">
              Weekly routine of {week.of.name}. Rows are days, columns are times.
            </caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="border-paper-line text-paper-muted w-24 border p-2 text-left text-xs font-semibold uppercase"
                >
                  Day
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className="border-paper-line border p-2 text-center text-xs font-semibold tabular-nums whitespace-nowrap"
                  >
                    {span(column.start, column.end)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day}>
                  <th
                    scope="row"
                    className="border-paper-line border p-2 text-left align-middle font-bold"
                  >
                    <span className="hidden sm:inline">{DAY_NAMES[day]}</span>
                    <span className="sm:hidden">{DAY_SHORT[day]}</span>
                    <span className="text-paper-muted block text-[11px] font-normal tabular-nums">
                      {perDay.get(day) ?? 0} {perDay.get(day) === 1 ? "class" : "classes"}
                    </span>
                  </th>
                  {columns.map((column) => {
                    const here = entries.filter(
                      (entry) =>
                        entry.weekday === day &&
                        entry.starts_at === column.start &&
                        entry.ends_at === column.end
                    );
                    return (
                      <td
                        key={column.key}
                        className="border-paper-line h-16 border px-2 py-1.5 align-top"
                      >
                        {here.map((entry) => {
                          const key = entry.subject?.id ?? `title:${entryWhat(entry)}`;
                          return (
                            <div key={entry.id} className="leading-tight">
                              <span className="flex items-center gap-1.5 font-bold">
                                <span
                                  aria-hidden
                                  className={cn(
                                    "size-1.5 shrink-0 rounded-full",
                                    toneDotClass[subjectTone(key)]
                                  )}
                                />
                                {entry.section_label}
                              </span>
                              <span className="text-paper-muted block text-xs">
                                {[
                                  entryWhat(entry),
                                  isTeacher
                                    ? entry.room?.name
                                    : entry.teacher && shortName(entry.teacher.name),
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </div>
                          );
                        })}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ChangesList
        changes={week.changes}
        teacherId={isTeacher ? week.of.id : undefined}
        withClass
      />
      <div className="h-6" />
    </Paper>
  );
}
