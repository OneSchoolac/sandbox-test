import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { cn } from "@/lib/utils";
import { IconCalendarMinus, IconTrash, IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import type { ScheduleValues } from "../schema";
import { byWeekOrder, DAY_NAMES, fromMinutes, minutes } from "../utils";

type Row = ScheduleValues["shortDays"][number]["rows"][number];
type Quick = { start: string; length: string; breakLength: string; classes: string };

/** Every period as on a normal day. */
const normalRows = (periods: ScheduleValues["periods"]): Row[] =>
  periods.map((p) => ({ held: true, starts_at: p.starts_at, ends_at: p.ends_at }));

/** A shorter day: the first N classes of M minutes, breaks of B minutes between them. */
function quickRows(periods: ScheduleValues["periods"], q: Quick): Row[] {
  const length = Math.max(5, Number(q.length) || 35);
  const breakLength = Math.max(0, Number(q.breakLength) || 0);
  const classes = Math.max(1, Number(q.classes) || 1);
  let at = minutes(q.start || periods[0]?.starts_at || "08:00");
  let held = 0;
  return periods.map((period, index) => {
    const isClass = period.kind === "class";
    const classesLeft = periods.slice(index + 1).some((p) => p.kind === "class");
    const keep = isClass ? held < classes : held > 0 && held < classes && classesLeft && breakLength > 0;
    if (!keep) return { held: false, starts_at: period.starts_at, ends_at: period.ends_at };
    const size = isClass ? length : breakLength;
    const row = { held: true, starts_at: fromMinutes(at), ends_at: fromMinutes(at + size) };
    at += size;
    if (isClass) held += 1;
    return row;
  });
}

/**
 * Short days (e.g. a Thursday half day): one weekday where periods keep other
 * times or aren't held. Rows line up with the period list above.
 */
export function ShortDaysEditor() {
  const form = useFormContext<ScheduleValues>();
  const days = useFieldArray({ control: form.control, name: "shortDays" });
  const weekdays = form.watch("weekdays");
  const periods = form.watch("periods");
  const shortDays = form.watch("shortDays");
  const [quick, setQuick] = useState<Quick>({ start: "", length: "35", breakLength: "15", classes: "4" });

  const free = [...weekdays]
    .filter((day) => !shortDays.some((s) => s.weekday === day))
    .sort(byWeekOrder);
  const errors = form.formState.errors.shortDays;

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-semibold">Short days</legend>
      <p className="text-muted-foreground -mt-1 text-sm">
        For a day with other times, such as a Thursday half day. Classes on that day use these
        times, and clashes are checked with them.
      </p>

      {days.fields.map((field, dayIndex) => {
        const day = shortDays[dayIndex];
        if (!day) return null;
        const notSchoolDay = !weekdays.includes(day.weekday);
        const setRows = (rows: Row[]) =>
          form.setValue(`shortDays.${dayIndex}.rows`, rows, { shouldValidate: true, shouldDirty: true });
        return (
          <div key={field.id} className="grid gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{DAY_NAMES[day.weekday]}</p>
              {notSchoolDay && (
                <span className="text-muted-foreground text-xs">
                  Not a school day any more, so it will be dropped when you save.
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive ml-auto"
                onClick={() => days.remove(dayIndex)}
              >
                <IconTrash />
                Use normal times
              </Button>
            </div>

            <div className="bg-muted/50 flex flex-wrap items-end gap-3 rounded-md p-3">
              {(
                [
                  ["start", "First bell", "time"],
                  ["classes", "Classes held", "number"],
                  ["length", "Minutes each", "number"],
                  ["breakLength", "Break minutes", "number"],
                ] as const
              ).map(([key, label, type]) => (
                <div key={key} className="grid w-28 gap-1">
                  <Label htmlFor={`short-${dayIndex}-${key}`} className="text-xs">
                    {label}
                  </Label>
                  <Input
                    id={`short-${dayIndex}-${key}`}
                    type={type}
                    min={type === "number" ? 0 : undefined}
                    value={key === "start" ? quick.start || periods[0]?.starts_at || "" : quick[key]}
                    onChange={(e) => setQuick((q) => ({ ...q, [key]: e.target.value }))}
                  />
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => setRows(quickRows(periods, quick))}>
                <IconWand />
                Fill {DAY_NAMES[day.weekday]}
              </Button>
            </div>

            <div className="grid gap-1.5">
              {periods.map((period, index) => {
                const row = day.rows[index] ?? {
                  held: true,
                  starts_at: period.starts_at,
                  ends_at: period.ends_at,
                };
                const rowErrors = errors?.[dayIndex]?.rows?.[index];
                const setRow = (patch: Partial<Row>) => {
                  const rows = periods.map(
                    (p, i) => day.rows[i] ?? { held: true, starts_at: p.starts_at, ends_at: p.ends_at }
                  );
                  rows[index] = { ...row, ...patch };
                  setRows(rows);
                };
                const id = `short-${dayIndex}-held-${index}`;
                return (
                  <div
                    key={`${field.id}-${index}`}
                    className={cn(
                      "grid grid-cols-[minmax(0,1fr)_7rem_7rem] items-center gap-2",
                      !row.held && "text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={id}
                        checked={row.held}
                        onCheckedChange={(checked: boolean | "indeterminate") => setRow({ held: checked === true })}
                      />
                      <Label htmlFor={id} className={cn("font-normal", !row.held && "line-through")}>
                        {period.label || `Period ${index + 1}`}
                        {period.kind === "break" && (
                          <span className="text-muted-foreground ml-1 text-xs">(break)</span>
                        )}
                      </Label>
                      {!row.held && <span className="text-xs">not held</span>}
                    </div>
                    <Input
                      type="time"
                      disabled={!row.held}
                      aria-label={`${period.label} starts on ${DAY_NAMES[day.weekday]}`}
                      aria-invalid={!!rowErrors?.starts_at}
                      value={row.starts_at}
                      onChange={(e) => setRow({ starts_at: e.target.value })}
                    />
                    <Input
                      type="time"
                      disabled={!row.held}
                      aria-label={`${period.label} ends on ${DAY_NAMES[day.weekday]}`}
                      aria-invalid={!!rowErrors?.ends_at}
                      value={row.ends_at}
                      onChange={(e) => setRow({ ends_at: e.target.value })}
                    />
                    {(rowErrors?.starts_at || rowErrors?.ends_at) && (
                      <p className="text-destructive col-span-full text-xs">
                        {rowErrors.starts_at?.message ?? rowErrors.ends_at?.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {free.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <IconCalendarMinus className="text-muted-foreground size-4" aria-hidden />
          <span className="text-sm">Add a short day:</span>
          {free.map((day) => (
            <Button
              key={day}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => days.append({ weekday: day, rows: normalRows(periods) })}
            >
              {DAY_NAMES[day]}
            </Button>
          ))}
        </div>
      )}
    </fieldset>
  );
}
