import type {
  ApiPeriod,
  BellScheduleBody,
  EntryBody,
  PeriodDay,
} from "@/api/services/routineService";
import { z } from "zod";

/** Select value for "no teacher / no room". */
export const NONE = "none";
/** Subject select value for a named activity (Assembly, Library, Games). */
export const ACTIVITY = "activity";

export const entrySchema = z
  .object({
    weekday: z.string().min(1, "Pick a day"),
    periodId: z.string().min(1, "Pick a period"),
    subjectId: z.string().min(1, "Pick a subject or an activity"),
    title: z.string().max(40, "Keep it under 40 characters"),
    teacherId: z.string(),
    roomId: z.string(),
    groupLabel: z.string().max(30, "Keep it under 30 characters"),
    note: z.string().max(120, "Keep it under 120 characters"),
    combineSectionIds: z.array(z.string()).max(10),
  })
  .refine((v) => v.subjectId !== ACTIVITY || v.title.trim().length > 0, {
    path: ["title"],
    message: "Name the activity, e.g. Assembly",
  });

export type EntryValues = z.infer<typeof entrySchema>;

export function toEntryBody(values: EntryValues): EntryBody {
  const activity = values.subjectId === ACTIVITY;
  return {
    weekday: Number(values.weekday),
    bell_period_id: values.periodId,
    subject_id: activity ? null : values.subjectId,
    title: activity ? values.title.trim() : null,
    teacher_profile_id: values.teacherId === NONE ? null : values.teacherId,
    room_id: values.roomId === NONE ? null : values.roomId,
    group_label: values.groupLabel.trim() || null,
    note: values.note.trim() || null,
    combine_section_ids: values.combineSectionIds,
  };
}

const time = z.string().regex(/^\d{2}:\d{2}$/, "Use a time like 08:30");

export const scheduleSchema = z
  .object({
    name: z.string().trim().min(1, "Name these bell times").max(60),
    weekdays: z.array(z.number()).min(1, "Pick at least one day"),
    periods: z
      .array(
        z
          .object({
            id: z.string().optional(),
            label: z.string().trim().min(1, "Name it").max(20),
            kind: z.enum(["class", "break"]),
            starts_at: time,
            ends_at: time,
          })
          .refine((p) => p.starts_at < p.ends_at, {
            path: ["ends_at"],
            message: "Ends before it starts",
          })
      )
      .min(1, "Add at least one period")
      .max(20),
    /** Short days: one row per period, in the same order as `periods`. */
    shortDays: z.array(
      z.object({
        weekday: z.number(),
        rows: z.array(z.object({ held: z.boolean(), starts_at: time, ends_at: time })),
      })
    ),
  })
  .superRefine((value, ctx) => {
    value.shortDays.forEach((day, dayIndex) => {
      let before: { label: string; ends_at: string } | null = null;
      day.rows.forEach((row, index) => {
        if (!row.held || index >= value.periods.length) return;
        const label = value.periods[index].label || `period ${index + 1}`;
        if (row.starts_at >= row.ends_at)
          ctx.addIssue({
            code: "custom",
            path: ["shortDays", dayIndex, "rows", index, "ends_at"],
            message: `${label} ends before it starts`,
          });
        else if (before && row.starts_at < before.ends_at)
          ctx.addIssue({
            code: "custom",
            path: ["shortDays", dayIndex, "rows", index, "starts_at"],
            message: `${label} starts before ${before.label} ends`,
          });
        before = { label, ends_at: row.ends_at };
      });
    });
    if (!value.periods.some((p) => p.kind === "class"))
      ctx.addIssue({ code: "custom", path: ["periods"], message: "Add at least one class period" });
    value.periods.forEach((period, index) => {
      const before = value.periods[index - 1];
      if (before && period.starts_at < before.ends_at)
        ctx.addIssue({
          code: "custom",
          path: ["periods", index, "starts_at"],
          message: `Starts before ${before.label || "the period above"} ends`,
        });
    });
  });

export type ScheduleValues = z.infer<typeof scheduleSchema>;

/** Form values → API body: short-day rows become per-period `days`. */
export function toScheduleBody(values: ScheduleValues): BellScheduleBody {
  return {
    name: values.name,
    weekdays: values.weekdays,
    periods: values.periods.map((period, index) => ({
      ...period,
      days: values.shortDays
        .filter((day) => values.weekdays.includes(day.weekday))
        .flatMap((day): PeriodDay[] => {
          const row = day.rows[index];
          if (!row) return [];
          if (!row.held)
            return [{ weekday: day.weekday, is_off: true, starts_at: null, ends_at: null }];
          if (row.starts_at === period.starts_at && row.ends_at === period.ends_at) return [];
          return [{ weekday: day.weekday, is_off: false, starts_at: row.starts_at, ends_at: row.ends_at }];
        }),
    })),
  };
}

/** API periods → one short-day block per weekday that has its own times. */
export function shortDaysOf(periods: ApiPeriod[]): ScheduleValues["shortDays"] {
  const days = [...new Set(periods.flatMap((p) => p.days.map((d) => d.weekday)))];
  return days.map((weekday) => ({
    weekday,
    rows: periods.map((period) => {
      const own = period.days.find((d) => d.weekday === weekday);
      if (!own) return { held: true, starts_at: period.starts_at, ends_at: period.ends_at };
      return {
        held: !own.is_off,
        starts_at: own.starts_at ?? period.starts_at,
        ends_at: own.ends_at ?? period.ends_at,
      };
    }),
  }));
}

export const roomSchema = z.object({
  name: z.string().trim().min(1, "Name the room, e.g. 204 or Science lab").max(40),
  building: z.string().trim().max(60),
  capacity: z
    .string()
    .trim()
    .regex(/^\d*$/, "Seats as a number")
    .refine((v) => v === "" || (Number(v) >= 1 && Number(v) <= 2000), "1 to 2000 seats"),
});

export type RoomValues = z.infer<typeof roomSchema>;

/** Keep short-day rows lined up when a period is removed from the list. */
export function dropShortDayRow(
  shortDays: ScheduleValues["shortDays"],
  index: number
): ScheduleValues["shortDays"] {
  return shortDays.map((day) => ({ ...day, rows: day.rows.filter((_, i) => i !== index) }));
}
