import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertTriangle, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import {
  useCancelEntry,
  useCreateEntry,
  useImpactPreview,
  useUpdateEntry,
} from "@/api/hooks/useCalendar";
import { useBellSchedules } from "@/api/hooks/useRoutine";
import { useClassLevels } from "@/api/hooks/useSchool";
import type {
  ApiCalendarEntry,
  CalendarExam,
  CalendarImpact,
  EntryBody,
  EntryKind,
  EntrySource,
} from "@/api/services/calendarService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import RadioGroup from "@/components/common/RadioGroup";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormDateField } from "@/components/FormFields/FormDateField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { RadioField } from "@/components/RadioField";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { AmendmentFields } from "@/pages/Academic/shared/calendar/AmendmentFields";
import {
  emptyAmendment,
  formatRange,
  kindMeta,
  kindOptions,
  sourceOptions,
  toAmendment,
} from "@/pages/Academic/shared/calendar/utils";
import { ImpactDialog } from "./ImpactDialog";

const schema = z
  .object({
    kind: z.string().min(1, "Choose a type"),
    title: z.string().trim().min(1, "Give it a name").max(120),
    title_bn: z.string().max(120),
    starts_on: z.string().min(1, "Choose the first day"),
    ends_on: z.string().min(1, "Choose the last day"),
    bell_schedule_id: z.string(),
    source: z.string(),
    is_tentative: z.boolean(),
    reference: z.string().max(120),
    note: z.string().max(500),
    visible_to_families: z.boolean(),
    audience: z.enum(["all", "levels", "shifts"]),
    class_level_ids: z.array(z.string()),
    bell_schedule_ids: z.array(z.string()),
    amendment: z.object({ reason: z.string(), reference: z.string(), note: z.string() }),
  })
  .refine((v) => v.starts_on <= v.ends_on, {
    path: ["ends_on"],
    message: "The last day can't be before the first day",
  })
  .refine((v) => v.audience !== "levels" || v.class_level_ids.length > 0, {
    path: ["class_level_ids"],
    message: "Pick at least one class",
  })
  .refine((v) => v.audience !== "shifts" || v.bell_schedule_ids.length > 0, {
    path: ["bell_schedule_ids"],
    message: "Pick at least one shift",
  });

type Values = z.infer<typeof schema>;

const CLOSING: EntryKind[] = ["holiday", "vacation", "closure", "staff_day"];

function defaults(entry: ApiCalendarEntry | undefined, date: string | undefined): Values {
  const levels = entry?.class_levels.map((l) => l.id) ?? [];
  const bells = entry?.bell_schedules.map((b) => b.id) ?? [];
  return {
    kind: entry?.kind ?? "holiday",
    title: entry?.title ?? "",
    title_bn: entry?.title_bn ?? "",
    starts_on: entry?.starts_on ?? date ?? "",
    ends_on: entry?.ends_on ?? date ?? "",
    bell_schedule_id: entry?.bell_schedule?.id ?? "",
    source: entry?.source ?? "school",
    is_tentative: entry?.is_tentative ?? false,
    reference: entry?.reference ?? "",
    note: entry?.note ?? "",
    visible_to_families: entry?.visible_to_families ?? true,
    audience: levels.length ? "levels" : bells.length ? "shifts" : "all",
    class_level_ids: levels,
    bell_schedule_ids: bells,
    amendment: emptyAmendment,
  };
}

type EntrySheetProps = {
  year: ApiAcademicYear;
  /** Edit this entry; add a new one when absent. */
  entry?: ApiCalendarEntry;
  /** First day for a new entry (the clicked day). */
  date?: string;
  exams: CalendarExam[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Add or edit one calendar entry (docs/prd/dashboard/10-academic-calendar.md
 * §Screens 3). On a published year every save is an amendment with a reason.
 */
export function EntrySheet({ year, entry, date, exams, open, onOpenChange }: EntrySheetProps) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults(entry, date) });
  const levels = useClassLevels();
  const bells = useBellSchedules();
  const published = year.status === "published";
  const revision = (year.revision ?? 0) + 1;
  const close = () => onOpenChange(false);
  const handlers = {
    onSuccess: close,
    onError: (err: unknown) => {
      reportError(err, form);
      return true;
    },
  };
  const create = useCreateEntry(year.id, handlers);
  const update = useUpdateEntry(handlers);
  const cancel = useCancelEntry(handlers);
  const preview = useImpactPreview(year.id);
  const pending = create.isPending || update.isPending || cancel.isPending || preview.isPending;
  // A published year shows what a change moves before it is saved.
  const [review, setReview] = useState<{ impact: CalendarImpact; action: string; run: () => void }>();
  const guard = (body: Parameters<typeof preview.mutate>[0], action: string, run: () => void) => {
    if (!published) return run();
    preview.mutate(body, {
      onSuccess: (impact) => setReview({ impact, action, run }),
      onError: (err) => reportError(err, form),
    });
  };

  const [kind, startsOn, endsOn, audience] = form.watch(["kind", "starts_on", "ends_on", "audience"]);
  const clashes =
    CLOSING.includes(kind as EntryKind) && startsOn && endsOn
      ? exams.filter((x) => x.starts_on <= endsOn && startsOn <= x.ends_on)
      : [];

  const needsReason = (values: Values) => {
    if (published && !values.amendment.reason) {
      form.setError("amendment.reason", { message: "Say why the published calendar changes" });
      return true;
    }
    return false;
  };

  const submit = form.handleSubmit((values) => {
    if (needsReason(values)) return;
    const change: EntryBody = {
      kind: values.kind as EntryKind,
      title: values.title.trim(),
      title_bn: values.title_bn.trim() || null,
      starts_on: values.starts_on,
      ends_on: values.ends_on,
      bell_schedule_id: values.kind === "short_day" && values.bell_schedule_id ? values.bell_schedule_id : null,
      source: values.source as EntrySource,
      is_tentative: values.is_tentative,
      reference: values.reference.trim() || null,
      note: values.note.trim() || null,
      visible_to_families: values.visible_to_families,
      class_level_ids: values.audience === "levels" ? values.class_level_ids : [],
      bell_schedule_ids: values.audience === "shifts" ? values.bell_schedule_ids : [],
    };
    const body: EntryBody = published ? { ...change, amendment: toAmendment(values.amendment) } : change;
    guard({ entry_id: entry?.id, change }, entry ? "Save change" : "Add", () =>
      entry ? update.mutate({ id: entry.id, body }) : create.mutate(body)
    );
  });

  const remove = () => {
    if (!entry || needsReason(form.getValues())) return;
    guard({ entry_id: entry.id, cancel: true }, "Cancel entry", () =>
      cancel.mutate({
        id: entry.id,
        title: entry.title,
        amendment: published ? toAmendment(form.getValues().amendment) : undefined,
      })
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">{entry ? `Edit ${entry.title}` : "Add to the calendar"}</SheetTitle>
          <SheetDescription>
            {year.name}
            {published && ` · part of amendment r${revision}`}
          </SheetDescription>
        </SheetHeader>

        <FormProvider {...form}>
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-5">
              <FormSelectField<Values> name="kind" label="Type" required options={kindOptions} />
              <FormTextField<Values> name="title" label="Title" required placeholder="e.g. Shaheed Day" />
              <FormTextField<Values> name="title_bn" label="Title in Bangla" placeholder="Optional" />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormDateField<Values> name="starts_on" label="From" required />
                <FormDateField<Values> name="ends_on" label="To" required />
              </div>
              {clashes.length > 0 && (
                <p className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                  <IconAlertTriangle
                    className={cn("mt-0.5 size-4 shrink-0", toneTextClass.warning)}
                    aria-hidden
                  />
                  <span>
                    {clashes.length === 1 ? "An exam falls" : `${clashes.length} exams fall`} in this range:{" "}
                    {clashes.map((x) => `${x.name} (${formatRange(x.starts_on, x.ends_on)})`).join(", ")}.
                    Reschedule it in Exams if needed.
                  </span>
                </p>
              )}
              {kind === "short_day" && (
                <FormSelectField<Values>
                  name="bell_schedule_id"
                  label="Timings"
                  description="Optional: bell times for these days, e.g. Ramadan timings."
                  placeholder="Usual bell times"
                  options={(bells.data?.items ?? []).map((b) => ({ value: b.id, label: b.name }))}
                />
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <FormSelectField<Values> name="source" label="Source" options={sourceOptions} />
                <FormTextField<Values> name="reference" label="Notice / memo no." placeholder="Optional" />
              </div>

              <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-semibold">Applies to</legend>
                <Controller
                  control={form.control}
                  name="audience"
                  render={({ field }) => (
                    <RadioGroup value={field.value} onValueChange={field.onChange} className="gap-3">
                      <RadioField value="all" label="Everyone" />
                      <RadioField value="levels" label="Some classes" />
                      <RadioField
                        value="shifts"
                        label="A shift"
                        disabled={!bells.data?.items.length}
                        description={bells.data?.items.length ? undefined : "No bell times set up yet."}
                      />
                    </RadioGroup>
                  )}
                />
                {audience === "levels" && (
                  <AudienceChips
                    name="class_level_ids"
                    label="Classes"
                    options={(levels.data?.items ?? []).map((l) => ({ value: l.id, label: l.name }))}
                    control={form.control}
                  />
                )}
                {audience === "shifts" && (
                  <AudienceChips
                    name="bell_schedule_ids"
                    label="Shifts"
                    options={(bells.data?.items ?? []).map((b) => ({ value: b.id, label: b.name }))}
                    control={form.control}
                  />
                )}
              </fieldset>

              <Controller
                control={form.control}
                name="is_tentative"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Tentative"
                    description="Depends on moon sighting or an announcement. Shown with a dashed border."
                  />
                )}
              />
              <Controller
                control={form.control}
                name="visible_to_families"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Show to students and guardians"
                  />
                )}
              />
              <FormTextField<Values> name="note" label="Note" placeholder="Optional" />
              {published && <AmendmentFields<Values> revision={revision} />}
            </div>

            <SheetFooter className="mt-0 flex-row items-center justify-between border-t px-6 py-4">
              {entry ? (
                <Button type="button" variant="ghost" disabled={pending} onClick={remove}>
                  <IconTrash />
                  {published ? "Cancel entry" : "Remove"}
                </Button>
              ) : (
                <span className="text-muted-foreground text-sm">{kindMeta[kind as EntryKind]?.effect}</span>
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={close}>
                  Close
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : entry ? "Save" : "Add"}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </FormProvider>
        {review && (
          <ImpactDialog
            impact={review.impact}
            action={review.action}
            pending={create.isPending || update.isPending || cancel.isPending}
            onConfirm={review.run}
            onOpenChange={(next) => !next && setReview(undefined)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function AudienceChips({
  name,
  label,
  options,
  control,
}: {
  name: "class_level_ids" | "bell_schedule_ids";
  label: string;
  options: { value: string; label: string }[];
  control: ReturnType<typeof useForm<Values>>["control"];
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="grid gap-2 pl-7">
          <Label className="sr-only">{label}</Label>
          <ChipGroup
            type="multiple"
            aria-label={label}
            value={field.value}
            onValueChange={field.onChange}
            options={options}
          />
          {fieldState.error && <p className="text-destructive text-sm">{fieldState.error.message}</p>}
        </div>
      )}
    />
  );
}
