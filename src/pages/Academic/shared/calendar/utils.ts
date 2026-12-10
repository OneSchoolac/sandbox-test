// Academic calendar labels, tones and date formats, shared by the year list and
// the year grid (docs/prd/dashboard/10-academic-calendar.md).
import type {
  Amendment,
  AmendmentReason,
  ApiCalendarEntry,
  DayEffect,
  EntryKind,
  EntrySource,
} from "@/api/services/calendarService";
import type { YearStatus } from "@/api/services/schoolService";
import { formatDay, formatSpan } from "@/lib/dates";
import type { Tone } from "@/lib/tones";

/** D12: dates follow the school's format (`lib/dates`, default dd/mm/yyyy). */
export const formatDate = (iso: string) => formatDay(iso);

export const formatRange = (from: string, to: string) => formatSpan(from, to);

export type KindMeta = {
  label: string;
  /** One letter in the day cell, so colour is never the only cue. */
  letter: string;
  tone: Tone;
  /** What it does to the day, in words. */
  effect: string;
};

export const kindMeta: Record<EntryKind, KindMeta> = {
  holiday: { label: "Holiday", letter: "H", tone: "warning", effect: "School closed" },
  vacation: { label: "Vacation", letter: "V", tone: "warning", effect: "School closed" },
  closure: { label: "Closure", letter: "C", tone: "danger", effect: "School closed" },
  staff_day: { label: "Staff day", letter: "S", tone: "brand", effect: "Students off, staff in" },
  short_day: { label: "Short day", letter: "½", tone: "brand", effect: "Special timings" },
  makeup_day: { label: "Make-up day", letter: "M", tone: "success", effect: "School open" },
  event: { label: "Event", letter: "•", tone: "teal", effect: "Day unchanged" },
  deadline: { label: "Deadline", letter: "•", tone: "pink", effect: "Day unchanged" },
};

export const kindOptions = (Object.keys(kindMeta) as EntryKind[]).map((value) => ({
  value,
  label: `${kindMeta[value].label} · ${kindMeta[value].effect}`,
}));

/** Day-cell look for a resolved effect (entries decide the exact tone). */
export const effectTone: Record<Exclude<DayEffect, "none">, Tone> = {
  open: "neutral",
  short: "brand",
  staff_only: "brand",
  closed: "warning",
};

export const sourceOptions: { value: EntrySource; label: string }[] = [
  { value: "govt", label: "Government" },
  { value: "board", label: "Education board" },
  { value: "school", label: "School" },
  { value: "discretionary", label: "Head's discretion" },
];

export const reasonOptions: { value: AmendmentReason; label: string }[] = [
  { value: "govt_notice", label: "Government notice" },
  { value: "moon_sighting", label: "Moon sighting" },
  { value: "weather", label: "Weather" },
  { value: "unrest", label: "Unrest" },
  { value: "correction", label: "Correction" },
  { value: "other", label: "Other" },
];

export const reasonLabel = (reason: string) =>
  reason === "initial"
    ? "First publish"
    : (reasonOptions.find((r) => r.value === reason)?.label ?? reason);

export const yearStatusMeta: Record<YearStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "success" },
  closed: { label: "Closed", tone: "purple" },
};

export type AmendmentValues = { reason: string; reference: string; note: string };

export const emptyAmendment: AmendmentValues = { reason: "", reference: "", note: "" };

/** The API body for a filled amendment block. */
export const toAmendment = (values: AmendmentValues): Amendment => ({
  reason: values.reason as Amendment["reason"],
  reference: values.reference.trim() || null,
  note: values.note.trim() || null,
});

/** "Class 9, Morning shift" or "Everyone". */
export const audienceLabel = (entry: ApiCalendarEntry) => {
  const targets = [...entry.class_levels, ...entry.bell_schedules].map((t) => t.name);
  return targets.length ? targets.join(", ") : "Everyone";
};
