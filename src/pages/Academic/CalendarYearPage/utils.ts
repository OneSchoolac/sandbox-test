// Year grid helpers (docs/prd/dashboard/10-academic-calendar.md §Screens 2).
import type {
  ApiCalendarEntry,
  CalendarExam,
  CalendarImpact,
  DaysParams,
  ResolvedDay,
} from "@/api/services/calendarService";
import { toneClass } from "@/lib/tones";
import { kindMeta } from "@/pages/Academic/shared/calendar/utils";

export type DayLook = {
  letter: string;
  className: string;
  /** Spoken description: "holiday, Shaheed Day". */
  label: string;
};

/** How one resolved day reads in the grid; colour always comes with a letter. */
export function dayLook(
  day: ResolvedDay,
  entries: Map<string, ApiCalendarEntry>,
  exams: CalendarExam[]
): DayLook {
  if (!day.in_year) return { letter: "", className: "text-muted-foreground/50", label: "outside the year" };
  const matched = day.entry_ids.map((id) => entries.get(id)).filter((e) => !!e);
  const deciding = matched.find((e) => e.day_effect !== "none");
  const events = matched.filter((e) => e.day_effect === "none");
  const exam = exams.find((x) => x.starts_on <= day.date && day.date <= x.ends_on);
  const extra = [...events.map((e) => e.title), ...(exam ? [`exam: ${exam.name}`] : [])];
  const tail = extra.length ? `; ${extra.join(", ")}` : "";

  if (deciding) {
    const meta = kindMeta[deciding.kind];
    // A short day on a weekend leaves it closed: show it as the weekend.
    if (!(deciding.kind === "short_day" && day.effect === "closed")) {
      return {
        letter: meta.letter,
        className: toneClass[meta.tone],
        label: `${meta.label.toLowerCase()}, ${deciding.title}${tail}`,
      };
    }
  }
  if (day.weekend) return { letter: "w", className: "bg-muted text-muted-foreground", label: `weekend${tail}` };
  // Closed by an entry this reader can't see (families): no school, reason private.
  if (!day.is_school_day) return { letter: "–", className: toneClass.warning, label: `no school${tail}` };
  if (exam) return { letter: "E", className: toneClass.purple, label: `school day${tail}` };
  return { letter: events.length ? "•" : "", className: "", label: `school day${tail}` };
}


/** "all" | "staff" | "level:<id>" | "bell:<id>" → resolver audience params. */
export function audienceParams(value: string): Pick<DaysParams, "class_level_id" | "bell_schedule_id" | "staff"> {
  if (value === "staff") return { staff: true };
  if (value.startsWith("level:")) return { class_level_id: value.slice(6) };
  if (value.startsWith("bell:")) return { bell_schedule_id: value.slice(5) };
  return {};
}

export const effectWord: Record<ResolvedDay["effect"], string> = {
  open: "school day",
  short: "short day",
  staff_only: "staff only",
  closed: "closed",
};

/** "−3 school days", "+1 school day", "2 days change timings". */
export function impactLine(row: CalendarImpact["summary"][number]): string {
  const parts: string[] = [];
  const days = (n: number) => `${n} school day${n === 1 ? "" : "s"}`;
  if (row.school_days_lost) parts.push(`−${days(row.school_days_lost)}`);
  if (row.school_days_gained) parts.push(`+${days(row.school_days_gained)}`);
  const other = row.days_changed - row.school_days_lost - row.school_days_gained;
  if (other > 0) parts.push(`${other} day${other === 1 ? "" : "s"} change timings`);
  return parts.join(" · ") || "No change";
}
