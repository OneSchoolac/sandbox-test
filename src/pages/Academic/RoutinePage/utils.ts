// Pure helpers for the class routine page. Weekdays use 0 = Monday … 6 = Sunday
// (backend and school profile); the week is shown from Saturday, as schools here print it.
import type {
  ApiPeriod,
  ApiRoutineEntry,
  SubjectTarget,
} from "@/api/services/routineService";
import type { Tone } from "@/lib/tones";

export const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Saturday first. */
export const WEEK_ORDER = [5, 6, 0, 1, 2, 3, 4];

export const byWeekOrder = (a: number, b: number) =>
  WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b);

/** "13:05" → "1:05" (12-hour, no am/pm; a school day reads fine without it). */
export function clock(value: string) {
  const [h, m] = value.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")}`;
}

export const span = (start: string, end: string) =>
  `${clock(start)}–${clock(end)}`;

export const minutes = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

export const fromMinutes = (total: number) => {
  const wrapped = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
};

/** What the cell says first: the subject, or the activity's name. */
export const entryWhat = (entry: ApiRoutineEntry) =>
  entry.subject?.name ?? entry.title ?? "Class";

/** "Rina Akter" → "Rina A." for tight paper cells. */
export function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

const SUBJECT_TONES: Tone[] = ["brand", "teal", "purple", "warning", "pink", "success"];

/** A stable colour per subject, so the same subject reads the same across the week. */
export function subjectTone(key: string): Tone {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return SUBJECT_TONES[hash % SUBJECT_TONES.length];
}

/** Entries of one section, grouped by `weekday:periodId`. */
export function cellMap(entries: ApiRoutineEntry[]) {
  const map = new Map<string, ApiRoutineEntry[]>();
  for (const entry of entries) {
    const key = `${entry.weekday}:${entry.bell_period_id}`;
    map.set(key, [...(map.get(key) ?? []), entry]);
  }
  for (const list of map.values())
    list.sort((a, b) => (a.group_label ?? "").localeCompare(b.group_label ?? ""));
  return map;
}

export type TallyRow = { label: string; count: number; tone: Tone; target?: number };

/**
 * Periods a week: one line per subject/activity, most first. Subjects with a
 * weekly plan show it, including planned subjects not placed yet.
 */
export function tally(
  entries: ApiRoutineEntry[],
  targets: SubjectTarget[] = [],
  subjectNames: Record<string, string> = {}
) {
  const counts = new Map<string, TallyRow>();
  for (const entry of entries) {
    const key = entry.subject?.id ?? `title:${entryWhat(entry)}`;
    const row = counts.get(key) ?? {
      label: entryWhat(entry),
      count: 0,
      tone: subjectTone(key),
    };
    row.count += 1;
    counts.set(key, row);
  }
  for (const target of targets) {
    const row = counts.get(target.subject_id) ?? {
      label: subjectNames[target.subject_id] ?? "Subject",
      count: 0,
      tone: subjectTone(target.subject_id),
    };
    row.target = target.periods_per_week;
    counts.set(target.subject_id, row);
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label)
  );
}

/** A period's clock times on one weekday: a short day may change them, or skip it. */
export function periodTimes(period: ApiPeriod, weekday: number) {
  const own = period.days.find((d) => d.weekday === weekday);
  if (!own) return { starts_at: period.starts_at, ends_at: period.ends_at, changed: false };
  if (own.is_off || !own.starts_at || !own.ends_at) return null;
  return { starts_at: own.starts_at, ends_at: own.ends_at, changed: true };
}

/** Weekdays on which at least one period keeps other times or is skipped. */
export const shortDays = (periods: ApiPeriod[]) =>
  [...new Set(periods.flatMap((p) => p.days.map((d) => d.weekday)))].sort(byWeekOrder);

/** "2026-12-09" for a Date, in local time. */
export const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** JS getDay() (0 = Sunday) → our weekday (0 = Monday). */
export const weekdayOf = (iso: string) => (new Date(`${iso}T00:00:00`).getDay() + 6) % 7;

/** Columns for a teacher's or room's week: distinct clock ranges across shifts. */
export function timeColumns(entries: ApiRoutineEntry[]) {
  const seen = new Map<string, { start: string; end: string }>();
  for (const entry of entries)
    seen.set(`${entry.starts_at}-${entry.ends_at}`, {
      start: entry.starts_at,
      end: entry.ends_at,
    });
  return [...seen.entries()]
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

export const classPeriods = (periods: ApiPeriod[]) =>
  periods.filter((period) => period.kind === "class");

/** One row per combined class: "Class 9 A + Class 9 B" instead of two rows. */
export function mergeCombined(entries: ApiRoutineEntry[]) {
  const out: ApiRoutineEntry[] = [];
  const seen = new Map<string, number>();
  for (const entry of entries) {
    if (!entry.combine_id) {
      out.push(entry);
      continue;
    }
    const at = seen.get(entry.combine_id);
    if (at === undefined) {
      seen.set(entry.combine_id, out.length);
      out.push(entry);
    } else {
      out[at] = {
        ...out[at],
        section_label: `${out[at].section_label} + ${entry.section_label}`,
      };
    }
  }
  return out;
}
