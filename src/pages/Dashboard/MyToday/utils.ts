import type { BriefDay } from "@/api/services/calendarService";
import type {
  ApiRoutineEntry,
  ApiSubstitution,
  ApiWeek,
} from "@/api/services/routineService";

/** Poll interval while `/me/dashboard-settings` loads or fails (the server default too). */
export const DEFAULT_REFRESH_SECONDS = 45;
/** No pointer/key/touch/scroll input for this long pauses polling. */
export const IDLE_AFTER_MS = 5 * 60_000;

/** The school's clock. The backend's "today" is the Dhaka calendar day
 * (`platform/common.py: today()`), so the client must not use the browser zone. */
const SCHOOL_TZ = "Asia/Dhaka";
const DAY_MS = 86_400_000;

export type SchoolNow = {
  /** "YYYY-MM-DD" in Dhaka. */
  date: string;
  /** Python numbering, as the API uses: Monday = 0 … Sunday = 6. */
  weekday: number;
  /** Minutes since Dhaka midnight. */
  minutes: number;
};

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: SCHOOL_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function schoolNow(at: Date = new Date()): SchoolNow {
  const get = (type: string) =>
    parts.formatToParts(at).find((p) => p.type === type)?.value ?? "0";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  return {
    date,
    weekday: weekdayOf(date),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Calendar arithmetic on "YYYY-MM-DD" strings (UTC math: no DST drift). */
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

/** Monday = 0 … Sunday = 6. */
export const weekdayOf = (date: string) =>
  (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Days since 1970-01-01: a stable per-day index (quote of the day). */
export const dayNumber = (date: string) =>
  Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const formatDay = (date: string, style: "long" | "short" = "long") =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: style === "long" ? "long" : "short",
  });

export type PeriodKind =
  /** Mine, as planned. */
  | "own"
  /** Mine, but another teacher takes it this date. */
  | "covered"
  /** Mine, cancelled this date. */
  | "cancelled"
  /** Someone else's, and I am the substitute this date. */
  | "cover";

export type TodayPeriod = {
  key: string;
  kind: PeriodKind;
  entry: ApiRoutineEntry;
  /** Every section in a combined class, first one opens. */
  sectionLabels: string[];
  startsAt: number;
  endsAt: number;
  /** The admin's note on the change, if any. */
  changeNote: string | null;
  /** For "covered": who takes it. For "cover": whose class it is. */
  otherTeacher: string | null;
};

/** Teaching periods: taught by me, or covered by someone else (still shown). */
export const isTeaching = (p: TodayPeriod) => p.kind === "own" || p.kind === "cover";

/**
 * One school date's periods for the signed-in teacher, from `/me/routine`:
 * the weekly entries for that weekday, with that date's cover and
 * cancellations applied, plus classes the teacher covers for colleagues.
 * Combined classes (same `combine_id`) collapse to one row.
 */
export function buildDay(week: ApiWeek, date: string): TodayPeriod[] {
  // Holidays and closures in the published calendar hide the routine.
  if (closedDay(week, date)) return [];
  const weekday = weekdayOf(date);
  const myId = week.of.id;
  const changes = week.changes.filter((c) => c.on_date === date);
  const changeOf = new Map<string, ApiSubstitution>();
  for (const c of changes) changeOf.set(c.entry_id, c);

  const rows: { kind: PeriodKind; entry: ApiRoutineEntry; change?: ApiSubstitution }[] = [];
  for (const entry of week.entries) {
    if (entry.weekday !== weekday) continue;
    const change = changeOf.get(entry.id);
    // The week's entries are the teacher's own; a change on one either
    // cancels it or hands it to someone else.
    const kind: PeriodKind = !change
      ? "own"
      : change.is_cancelled
        ? "cancelled"
        : change.substitute && change.substitute.id !== myId
          ? "covered"
          : "own";
    rows.push({ kind, entry, change });
  }
  const own = new Set(week.entries.map((e) => e.id));
  for (const c of changes) {
    if (own.has(c.entry_id) || !c.entry || c.is_cancelled) continue;
    if (c.substitute?.id === myId) rows.push({ kind: "cover", entry: c.entry, change: c });
  }

  const groups = new Map<string, TodayPeriod>();
  for (const { kind, entry, change } of rows) {
    const key = entry.combine_id
      ? `${kind}:${entry.combine_id}:${entry.bell_period_id}`
      : `${kind}:${entry.id}`;
    const existing = groups.get(key);
    if (existing) {
      existing.sectionLabels.push(entry.section_label);
      continue;
    }
    groups.set(key, {
      key,
      kind,
      entry,
      sectionLabels: [entry.section_label],
      startsAt: toMinutes(entry.starts_at),
      endsAt: toMinutes(entry.ends_at),
      changeNote: change?.note ?? null,
      otherTeacher:
        kind === "covered"
          ? (change?.substitute?.name ?? null)
          : kind === "cover"
            ? (entry.teacher?.name ?? null)
            : null,
    });
  }
  return [...groups.values()].sort(
    (a, b) => a.startsAt - b.startsAt || a.sectionLabels[0].localeCompare(b.sectionLabels[0])
  );
}

/**
 * The calendar day that closes `date` for staff (holiday, vacation, closure),
 * from the next 14 days `/me/routine` carries. Dates outside a published
 * year fall back to the weekly routine.
 */
export function closedDay(week: ApiWeek, date: string): BriefDay | undefined {
  const day = week.calendar?.find((d) => d.date === date);
  return day && day.in_year && !day.is_school_day && !day.weekend ? day : undefined;
}

export type DayState = {
  periods: TodayPeriod[];
  current: TodayPeriod | undefined;
  next: TodayPeriod | undefined;
  /** No teaching left today (or none at all). */
  done: boolean;
};

export function dayState(periods: TodayPeriod[], minutes: number): DayState {
  const teaching = periods.filter(isTeaching);
  const current = teaching.find((p) => p.startsAt <= minutes && minutes < p.endsAt);
  const next = teaching.find((p) => p.startsAt > minutes);
  return { periods, current, next, done: !current && !next };
}

/** The first teaching period on a later school date, within two weeks. */
export function nextClass(week: ApiWeek, today: string) {
  for (let i = 1; i <= 14; i++) {
    const date = addDays(today, i);
    if (week.weekdays.length && !week.weekdays.includes(weekdayOf(date))) continue;
    const first = buildDay(week, date).find(isTeaching);
    if (first) return { date, period: first, isTomorrow: i === 1 };
  }
  return undefined;
}

export const subjectName = (entry: ApiRoutineEntry) =>
  entry.subject?.name ?? entry.title ?? "Class";

type ExamWork = {
  id: string;
  name: string;
  status: string;
  papers: number;
  submitted_papers: number;
  reopened_papers: number;
};

export type FinishItem = {
  key: string;
  text: string;
  /** Why it is on the list. */
  why: string;
  tone: "purple" | "warning";
  label: string;
};

/** Exam papers sent back for correction, or not yet submitted (unpublished exams). */
export const finishItems = (exams: ExamWork[]): FinishItem[] =>
  exams
    .filter((exam) => exam.status !== "published")
    .flatMap((exam) => {
      const waiting = exam.papers - exam.submitted_papers;
      const out: FinishItem[] = [];
      if (exam.reopened_papers)
        out.push({
          key: `${exam.id}-reopened`,
          text: exam.name,
          why: `${exam.reopened_papers} ${exam.reopened_papers === 1 ? "paper was" : "papers were"} sent back for correction`,
          tone: "purple",
          label: "Correct",
        });
      if (waiting > 0)
        out.push({
          key: `${exam.id}-submit`,
          text: exam.name,
          why: `${waiting} ${waiting === 1 ? "paper" : "papers"} still to submit`,
          tone: "warning",
          label: "Submit",
        });
      return out;
    });
