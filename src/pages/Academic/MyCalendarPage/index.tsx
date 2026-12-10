import { IconCalendarShare, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import { useMemo, useState } from "react";
import { useMyCalendar } from "@/api/hooks/useCalendar";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { DayPanel } from "@/pages/Academic/CalendarYearPage/components/DayPanel";
import { GridLegend, MiniMonth } from "@/pages/Academic/CalendarYearPage/components/YearGrid";
import { schoolNow } from "@/pages/Dashboard/MyToday/utils";
import { formatDate, reasonLabel } from "@/pages/Academic/shared/calendar/utils";
import { useDateSettings } from "@/hooks/useDateSettings";
import { CalendarFeedDialog } from "@/pages/Academic/shared/calendar/CalendarFeedDialog";
import { termOf } from "@/pages/Academic/shared/calendar/terms";
import { AgendaList } from "./components/AgendaList";

const iso = (d: Date) => format(d, "yyyy-MM-dd");

/**
 * Read-only school calendar for teachers, students and guardians (`calendar:read`,
 * docs/prd/dashboard/10-academic-calendar.md D8). One month at a time with an agenda.
 */
export default function MyCalendarPage() {
  useDateSettings();
  const today = schoolNow().date;
  const [month, setMonth] = useState(() => startOfMonth(parseISO(today)));
  const [studentId, setStudentId] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [feedOpen, setFeedOpen] = useState(false);
  const params = useMemo(
    () => ({
      from: iso(month),
      to: iso(endOfMonth(month)),
      ...(studentId ? { student_id: studentId } : {}),
    }),
    [month, studentId]
  );
  const query = useMyCalendar(params);
  const data = query.data;
  const days = useMemo(() => new Map((data?.days ?? []).map((d) => [d.date, d])), [data]);
  const entries = useMemo(() => new Map((data?.entries ?? []).map((e) => [e.id, e])), [data]);
  const child = data?.children.find((c) => c.id === data.student_id);
  const day = selected ? days.get(selected) : undefined;
  const schoolDays = data?.days.filter((d) => d.is_school_day).length ?? 0;
  // The term(s) this month touches: "Term 1" or "Term 1 → Term 2".
  const monthTerms = (data?.terms ?? []).map((t) => t.name).join(" → ");

  const step = (by: number) => {
    setMonth((m) => addMonths(m, by));
    setSelected(undefined);
  };

  return (
    <Page>
      <PageHeader
        title="School calendar"
        description={
          data?.viewer === "family"
            ? "Holidays, exams and events for your class. Dates can change; changes show here."
            : "Holidays, closures, staff days and exams from the published calendar."
        }
        actions={
          <>
            <Button size="lg" variant="outline" onClick={() => setFeedOpen(true)}>
              <IconCalendarShare />
              Add to calendar app
            </Button>
            {data && data.children.length > 1 ? (
            <Select
              value={data.student_id ?? undefined}
              onValueChange={(id) => {
                setStudentId(id);
                setSelected(undefined);
              }}
            >
              <SelectTrigger className="w-64" aria-label="Child">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {data.children.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} · {c.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            ) : null}
          </>
        }
      />
      {feedOpen && <CalendarFeedDialog open={feedOpen} onOpenChange={setFeedOpen} />}

      <QueryState query={query} label="the calendar" loadingClassName="h-96">
        {data && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="flex flex-col gap-6 xl:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Button variant="outline" size="icon" onClick={() => step(-1)}>
                      <IconChevronLeft />
                      <span className="sr-only">Previous month</span>
                    </Button>
                    <div className="text-center">
                      <CardTitle>{format(month, "MMMM yyyy")}</CardTitle>
                      <CardDescription>
                        {child ? `${child.name} · ${child.section} · ` : ""}
                        {monthTerms ? `${monthTerms} · ` : ""}
                        {schoolDays} school days
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => step(1)}>
                      <IconChevronRight />
                      <span className="sr-only">Next month</span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="mx-auto w-full max-w-xl">
                    <MiniMonth
                      month={month}
                      days={days}
                      entries={entries}
                      exams={data.exams}
                      selected={selected}
                      onSelect={setSelected}
                    />
                  </div>
                  <GridLegend />
                </CardContent>
              </Card>
              {day && (
                <DayPanel
                  day={day}
                  entries={data.entries}
                  exams={data.exams}
                  term={termOf(data.terms ?? [], day.date)?.name}
                />
              )}
            </div>

            <div className="flex flex-col gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>This month</CardTitle>
                </CardHeader>
                <CardContent>
                  <AgendaList entries={data.entries} exams={data.exams} onSelect={setSelected} />
                </CardContent>
              </Card>
              {data.changes.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Recent changes</CardTitle>
                    <CardDescription>The school updated its calendar.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 text-sm">
                      {data.changes.map((c) => (
                        <li key={c.number}>
                          <p className="font-medium">
                            Update {c.number} · {formatDate(c.published_at.slice(0, 10))}
                          </p>
                          <p className="text-muted-foreground">
                            {reasonLabel(c.reason)}
                            {c.note ? ` · ${c.note}` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </QueryState>
    </Page>
  );
}
