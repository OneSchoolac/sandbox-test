import { reportError } from "@/api/errors";
import { routineKeys } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import { isApiError } from "@/api/services/identityService";
import {
  createBellSchedule,
  deleteBellSchedule,
  updateBellSchedule,
  type ApiBellSchedule,
  type ApiClash,
} from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconPlus, IconTrash, IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import {
  dropShortDayRow,
  scheduleSchema,
  shortDaysOf,
  toScheduleBody,
  type ScheduleValues,
} from "../schema";
import { DAY_SHORT, fromMinutes, minutes, WEEK_ORDER } from "../utils";
import { ClashNotes } from "./ClashNotes";
import { ShortDaysEditor } from "./ShortDaysEditor";

type BellScheduleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit these bell times; leave out to create new ones. */
  schedule?: ApiBellSchedule;
  defaultWeekdays: number[];
  onSaved?: (schedule: ApiBellSchedule) => void;
};

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

type Quick = { start: string; count: string; length: string; breakAfter: string; breakLength: string };

/** Build a school day: N periods of M minutes, one break after period K. */
function quickPeriods(q: Quick): ScheduleValues["periods"] {
  const count = Math.min(12, Math.max(1, Number(q.count) || 1));
  const length = Math.max(5, Number(q.length) || 45);
  const breakAfter = Number(q.breakAfter) || 0;
  const breakLength = Math.max(0, Number(q.breakLength) || 0);
  let at = minutes(q.start || "08:00");
  const out: ScheduleValues["periods"] = [];
  for (let i = 0; i < count; i++) {
    out.push({ label: ORDINALS[i], kind: "class", starts_at: fromMinutes(at), ends_at: fromMinutes(at + length) });
    at += length;
    if (i + 1 === breakAfter && breakLength > 0 && i + 1 < count) {
      out.push({ label: "Tiffin", kind: "break", starts_at: fromMinutes(at), ends_at: fromMinutes(at + breakLength) });
      at += breakLength;
    }
  }
  return out;
}

/** Create or edit bell times (periods, breaks and school days). */
export function BellScheduleDialog({
  open,
  onOpenChange,
  schedule,
  defaultWeekdays,
  onSaved,
}: BellScheduleDialogProps) {
  const [quick, setQuick] = useState<Quick>({
    start: "08:00",
    count: "6",
    length: "45",
    breakAfter: "3",
    breakLength: "30",
  });
  const [clashes, setClashes] = useState<ApiClash[]>([]);
  const inUse = (schedule?.routine_count ?? 0) > 0;

  const form = useForm<ScheduleValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: schedule
      ? {
          name: schedule.name,
          weekdays: schedule.weekdays,
          periods: schedule.periods.map(({ id, label, kind, starts_at, ends_at }) => ({
            id,
            label,
            kind,
            starts_at,
            ends_at,
          })),
          shortDays: shortDaysOf(schedule.periods),
        }
      : { name: "", weekdays: defaultWeekdays, periods: quickPeriods(quick), shortDays: [] },
  });
  const periods = useFieldArray({ control: form.control, name: "periods" });
  const weekdays = form.watch("weekdays");
  const periodErrors = form.formState.errors.periods;

  const save = useSchoolMutation({
    mutationFn: (values: ScheduleValues) =>
      schedule
        ? updateBellSchedule(schedule.id, toScheduleBody(values))
        : createBellSchedule(toScheduleBody(values)),
    invalidate: [routineKeys.all],
    success: (saved) => `Bell times “${saved.name}” saved`,
    onSuccess: (saved) => {
      onSaved?.(saved);
      onOpenChange(false);
    },
    onError: (err) => {
      if (isApiError(err) && Array.isArray(err.details.clashes)) {
        setClashes(err.details.clashes as ApiClash[]);
      }
      reportError(err, form);
      return true;
    },
  });

  const remove = useSchoolMutation({
    mutationFn: () => deleteBellSchedule(schedule!.id),
    invalidate: [routineKeys.all],
    success: () => `Bell times “${schedule!.name}” deleted`,
    onSuccess: () => onOpenChange(false),
  });

  const addPeriod = () => {
    const list = form.getValues("periods");
    const last = list.at(-1);
    const length = last ? minutes(last.ends_at) - minutes(last.starts_at) : 45;
    const start = last ? minutes(last.ends_at) : minutes("08:00");
    const classCount = list.filter((p) => p.kind === "class").length;
    periods.append({
      label: ORDINALS[classCount] ?? `P${classCount + 1}`,
      kind: "class",
      starts_at: fromMinutes(start),
      ends_at: fromMinutes(start + Math.max(length, 5)),
    });
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={schedule ? `Edit ${schedule.name}` : "New bell times"}
      description={
        inUse
          ? `${schedule!.routine_count} ${schedule!.routine_count === 1 ? "routine uses" : "routines use"} these times. Changes apply to them at once; anything that would clash is refused.`
          : "The periods and breaks of one school day. Use separate bell times for each shift."
      }
      onSubmit={form.handleSubmit((values) => {
        setClashes([]);
        save.mutate(values);
      })}
      footer={
        <>
          {schedule && !inUse && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="text-destructive hover:text-destructive mr-auto"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              <IconTrash />
              Delete
            </Button>
          )}
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save bell times"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-6">
          <FormTextField<ScheduleValues>
            name="name"
            label="Name"
            placeholder="e.g. Morning shift"
            required
          />

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">School days</legend>
            <div className="flex flex-wrap gap-2">
              {WEEK_ORDER.map((day) => {
                const on = weekdays.includes(day);
                return (
                  <Button
                    key={day}
                    type="button"
                    variant={on ? "default" : "outline"}
                    size="sm"
                    aria-pressed={on}
                    className={cn("min-w-14", on && "dark:bg-ring")}
                    onClick={() =>
                      form.setValue(
                        "weekdays",
                        on ? weekdays.filter((d) => d !== day) : [...weekdays, day],
                        { shouldValidate: true }
                      )
                    }
                  >
                    {DAY_SHORT[day]}
                  </Button>
                );
              })}
            </div>
            {form.formState.errors.weekdays && (
              <p className="text-destructive text-xs">{form.formState.errors.weekdays.message}</p>
            )}
          </fieldset>

          {!inUse && (
            <div className="bg-muted/50 grid gap-3 rounded-lg border p-4">
              <p className="text-sm font-semibold">Quick fill</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {(
                  [
                    ["start", "First bell", "time"],
                    ["count", "Periods", "number"],
                    ["length", "Minutes each", "number"],
                    ["breakAfter", "Break after period", "number"],
                    ["breakLength", "Break minutes", "number"],
                  ] as const
                ).map(([key, label, type]) => (
                  <div key={key} className="grid gap-1.5">
                    <Label htmlFor={`quick-${key}`} className="text-xs">
                      {label}
                    </Label>
                    <Input
                      id={`quick-${key}`}
                      type={type}
                      min={type === "number" ? 0 : undefined}
                      value={quick[key]}
                      onChange={(e) => setQuick((q) => ({ ...q, [key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                className="justify-self-start"
                onClick={() => {
                  form.setValue("periods", quickPeriods(quick), { shouldValidate: true });
                  // New periods: short days start again from the normal times.
                  form.setValue("shortDays", []);
                }}
              >
                <IconWand />
                Fill the periods below
              </Button>
            </div>
          )}

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">Periods and breaks</legend>
            <div className="text-muted-foreground hidden grid-cols-[1fr_7rem_7rem_7rem_2.25rem] gap-2 px-1 text-xs sm:grid">
              <span>Name</span>
              <span>Type</span>
              <span>Starts</span>
              <span>Ends</span>
            </div>
            {periods.fields.map((field, index) => {
              const errors = periodErrors?.[index];
              const kind = form.watch(`periods.${index}.kind`);
              return (
                <div
                  key={field.id}
                  className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_7rem_7rem_7rem_2.25rem]"
                >
                  <Input
                    aria-label={`Period ${index + 1} name`}
                    aria-invalid={!!errors?.label}
                    {...form.register(`periods.${index}.label`)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    aria-label={`Period ${index + 1} type: ${kind}. Switch`}
                    onClick={() =>
                      form.setValue(`periods.${index}.kind`, kind === "class" ? "break" : "class")
                    }
                  >
                    {kind === "class" ? "Class" : "Break"}
                  </Button>
                  <Input
                    type="time"
                    aria-label={`Period ${index + 1} starts`}
                    aria-invalid={!!errors?.starts_at}
                    {...form.register(`periods.${index}.starts_at`)}
                  />
                  <Input
                    type="time"
                    aria-label={`Period ${index + 1} ends`}
                    aria-invalid={!!errors?.ends_at}
                    {...form.register(`periods.${index}.ends_at`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      form.setValue("shortDays", dropShortDayRow(form.getValues("shortDays"), index));
                      periods.remove(index);
                    }}
                    disabled={periods.fields.length === 1}
                  >
                    <IconTrash />
                    <span className="sr-only">Remove period {index + 1}</span>
                  </Button>
                  {(errors?.label || errors?.starts_at || errors?.ends_at) && (
                    <p className="text-destructive col-span-full text-xs">
                      {errors.label?.message ?? errors.starts_at?.message ?? errors.ends_at?.message}
                    </p>
                  )}
                </div>
              );
            })}
            {periodErrors?.root?.message || periodErrors?.message ? (
              <p className="text-destructive text-xs">
                {periodErrors.root?.message ?? periodErrors.message}
              </p>
            ) : null}
            <Button type="button" variant="outline" className="justify-self-start" onClick={addPeriod}>
              <IconPlus />
              Add period
            </Button>
          </fieldset>

          <ShortDaysEditor />

          {clashes.length > 0 && <ClashNotes clashes={clashes} />}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
