import { useCoverBoard } from "@/api/hooks/useRoutine";
import type { ApiRoutineEntry, ApiSubstitution } from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { QueryState } from "@/components/QueryState";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconChevronLeft, IconChevronRight, IconPencil, IconUserShare } from "@tabler/icons-react";
import { addDays, format, parseISO } from "date-fns";
import { useState } from "react";
import { DAY_NAMES, entryWhat, isoDate, mergeCombined, shortName, span } from "../utils";
import { Paper, PaperHeader } from "./Paper";

const ALL = "all";

type CoverBoardProps = {
  school: string;
  /** "YYYY-MM-DD" */
  onDate: string;
  onDateChange: (date: string) => void;
  onArrange: (entry: ApiRoutineEntry) => void;
};

/**
 * One date across the school: every class that day, who is away, and the
 * cover arranged so far. Pick the absent teacher to see just their classes.
 */
export function CoverBoard({ school, onDate, onDateChange, onArrange }: CoverBoardProps) {
  const board = useCoverBoard(onDate);
  const [absent, setAbsent] = useState(ALL);
  const entries = mergeCombined(board.data?.entries ?? []);
  const subs = new Map<string, ApiSubstitution>(
    (board.data?.substitutions ?? []).map((s) => [s.entry_id, s])
  );
  const teachers = [
    ...new Map(
      entries.filter((e) => e.teacher).map((e) => [e.teacher!.id, e.teacher!.name])
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const onLeave = new Set((board.data?.on_leave ?? []).map((t) => t.id));
  const day = board.data?.calendar_day;
  const closed = day && day.in_year && !day.is_school_day && !day.weekend ? day : undefined;
  const shown = absent === ALL ? entries : entries.filter((e) => e.teacher?.id === absent);
  const step = (days: number) => onDateChange(isoDate(addDays(parseISO(onDate), days)));
  const date = parseISO(onDate);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <div className="grid gap-1.5">
          <Label htmlFor="cover-date">Date</Label>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={() => step(-1)}>
              <IconChevronLeft />
              <span className="sr-only">Previous day</span>
            </Button>
            <Input
              id="cover-date"
              type="date"
              className="w-44"
              value={onDate}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
            />
            <Button variant="outline" size="icon" onClick={() => step(1)}>
              <IconChevronRight />
              <span className="sr-only">Next day</span>
            </Button>
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="cover-absent">Teacher away</Label>
          <Select value={absent} onValueChange={setAbsent}>
            <SelectTrigger id="cover-absent" className="w-64 data-[size=default]:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All classes that day</SelectItem>
              {teachers.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                  {onLeave.has(id) ? " · on leave" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <QueryState query={board} label="the day's classes" loadingClassName="h-96">
        {board.data && (
          <Paper stamp={{ label: "Cover", detail: format(date, "d MMM yyyy") }}>
            <PaperHeader
              school={school}
              title="Cover Sheet"
              lines={[
                { label: "Date", value: format(date, "EEEE d MMMM yyyy") },
                ...(board.data.academic_year
                  ? [{ label: "Academic year", value: board.data.academic_year.name }]
                  : []),
                { label: "Classes", value: String(entries.length) },
                { label: "Arranged", value: String(new Set(subs.keys()).size) },
              ]}
            />
            {closed && (
              <p
                role="status"
                className={cn("mx-6 mt-3 rounded-lg border px-4 py-3 text-sm sm:mx-10", toneSurfaceClass.warning)}
              >
                <span className="font-semibold">No school on this date</span>
                {closed.title && ` · ${closed.title}${closed.tentative ? " (tentative)" : ""}`}. The academic
                calendar closes it, so cover is usually not needed.
              </p>
            )}
            {board.data.on_leave.length > 0 && (
              <p className="px-6 pt-3 text-sm sm:px-10">
                <span className="font-semibold">On leave:</span>{" "}
                {board.data.on_leave.map((t) => t.name).join(", ")}
              </p>
            )}
            <div className="overflow-x-auto px-3 py-4 sm:px-6">
              {!board.data.academic_year ? (
                <p className="text-paper-muted p-6 text-center">This date is outside every academic year.</p>
              ) : shown.length === 0 ? (
                <p className="text-paper-muted p-6 text-center">
                  {entries.length === 0
                    ? `No published classes on ${DAY_NAMES[board.data.weekday]}s.`
                    : "This teacher has no classes that day."}
                </p>
              ) : (
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="text-paper-muted text-left text-xs uppercase">
                      {["Time", "Class", "Subject", "Teacher", "That day"].map((h) => (
                        <th key={h} scope="col" className="border-paper-line border p-2 font-semibold">
                          {h}
                        </th>
                      ))}
                      <th scope="col" className="border-paper-line border p-2 print:hidden">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((entry) => {
                      const sub = subs.get(entry.id);
                      const away = entry.teacher && onLeave.has(entry.teacher.id);
                      return (
                        <tr key={entry.id} className={cn(sub?.is_cancelled && "text-paper-muted")}>
                          <td className="border-paper-line border p-2 whitespace-nowrap tabular-nums">
                            {entry.period_label} · {span(entry.starts_at, entry.ends_at)}
                          </td>
                          <td className="border-paper-line border p-2">{entry.section_label}</td>
                          <td className="border-paper-line border p-2 font-semibold">{entryWhat(entry)}</td>
                          <td className="border-paper-line border p-2">
                            <span className={cn(sub && "line-through")}>
                              {entry.teacher ? shortName(entry.teacher.name) : "—"}
                            </span>
                            {away && <span className="text-paper-stamp ml-1 text-xs italic">on leave</span>}
                          </td>
                          <td className="border-paper-line border p-2">
                            {!sub ? (
                              <span className="text-paper-muted">As usual</span>
                            ) : sub.is_cancelled ? (
                              <span className="text-paper-stamp font-semibold">Cancelled</span>
                            ) : (
                              <span className="font-semibold">{sub.substitute?.name}</span>
                            )}
                            {sub?.note && <span className="text-paper-muted block text-xs italic">{sub.note}</span>}
                          </td>
                          <td className="border-paper-line border p-1 text-right print:hidden">
                            <Button
                              variant={!sub && away ? "default" : "outline"}
                              size="sm"
                              className={cn("font-sans", !sub && away && "dark:bg-ring")}
                              onClick={() => onArrange(entry)}
                            >
                              {sub ? <IconPencil /> : <IconUserShare />}
                              {sub ? "Change" : "Arrange cover"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </Paper>
        )}
      </QueryState>
    </div>
  );
}
