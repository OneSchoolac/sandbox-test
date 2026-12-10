import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import { calendarKeys, useUpdateYear } from "@/api/hooks/useCalendar";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { createAcademicYear, type ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormDateField } from "@/components/FormFields/FormDateField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { AmendmentFields } from "@/pages/Academic/shared/calendar/AmendmentFields";
import { emptyAmendment, toAmendment } from "@/pages/Academic/shared/calendar/utils";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter a name, e.g. 2027"),
    starts_on: z.string().min(1, "Choose the first day"),
    ends_on: z.string().min(1, "Choose the last day"),
    amendment: z.object({ reason: z.string(), reference: z.string(), note: z.string() }),
  })
  .refine((values) => values.starts_on < values.ends_on, {
    path: ["ends_on"],
    message: "The year must end after it starts",
  });

type Values = z.infer<typeof schema>;

type YearFormDialogProps = {
  /** Edit this year; create a new draft when absent. */
  year?: ApiAcademicYear;
  /** Suggested dates for a new year (the year after the latest). */
  suggestion?: Pick<ApiAcademicYear, "name" | "starts_on" | "ends_on">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** New year (a draft calendar) or rename / move the dates of an existing one. */
export function YearFormDialog({ year, suggestion, open, onOpenChange }: YearFormDialogProps) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: year?.name ?? suggestion?.name ?? "",
      starts_on: year?.starts_on ?? suggestion?.starts_on ?? "",
      ends_on: year?.ends_on ?? suggestion?.ends_on ?? "",
      amendment: emptyAmendment,
    },
  });
  const [startsOn, endsOn] = form.watch(["starts_on", "ends_on"]);
  const published = year?.status === "published";
  const datesChanged = !!year && (startsOn !== year.starts_on || endsOn !== year.ends_on);
  const needsAmendment = published && datesChanged;

  const create = useSchoolMutation({
    mutationFn: (values: Values) =>
      createAcademicYear({ name: values.name, starts_on: values.starts_on, ends_on: values.ends_on }),
    invalidate: [schoolKeys.years, calendarKeys.all],
    success: (created) => `${created.name} created as a draft`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });
  const update = useUpdateYear({
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });

  const submit = form.handleSubmit((values) => {
    if (!year) return create.mutate(values);
    if (needsAmendment && !values.amendment.reason) {
      form.setError("amendment.reason", { message: "Say why the dates change" });
      return;
    }
    update.mutate({
      id: year.id,
      body: {
        name: values.name,
        starts_on: values.starts_on,
        ends_on: values.ends_on,
        ...(needsAmendment ? { amendment: toAmendment(values.amendment) } : {}),
      },
    });
  });
  const pending = create.isPending || update.isPending;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={year ? `Edit ${year.name}` : "New academic year"}
      description={
        year
          ? "Exams, enrolments and calendar entries must still fit inside the dates."
          : "The calendar starts as a draft. Add holidays, then publish."
      }
      onSubmit={submit}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : year ? "Save" : "Create draft"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormTextField<Values> name="name" label="Session" placeholder="e.g. 2027" required />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormDateField<Values> name="starts_on" label="Starts" required />
            <FormDateField<Values> name="ends_on" label="Ends" required />
          </div>
          {needsAmendment && <AmendmentFields<Values> revision={(year.revision ?? 0) + 1} />}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
