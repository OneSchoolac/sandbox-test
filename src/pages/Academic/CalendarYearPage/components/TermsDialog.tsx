import { zodResolver } from "@hookform/resolvers/zod";
import { IconLayoutColumns, IconPlus, IconTrash } from "@tabler/icons-react";
import { addDays, format, parseISO } from "date-fns";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { reportError } from "@/api/errors";
import { useSaveTerms } from "@/api/hooks/useCalendar";
import type { ApiTerm } from "@/api/services/calendarService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormDateField } from "@/components/FormFields/FormDateField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { splitYear, termsSchema, toTermBody, toTermValues, type TermsValues } from "@/pages/Academic/shared/calendar/terms";

type TermsDialogProps = {
  year: ApiAcademicYear;
  terms: ApiTerm[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * The year's terms (phase 3, D4). Terms group school days for reports and the
 * School calendar; they never close or open a day, so saving is not an amendment.
 */
export function TermsDialog({ year, terms, open, onOpenChange }: TermsDialogProps) {
  const form = useForm<TermsValues>({ resolver: zodResolver(termsSchema), defaultValues: toTermValues(terms) });
  const rows = useFieldArray({ control: form.control, name: "items" });
  const save = useSaveTerms(year.id, {
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });
  const submit = form.handleSubmit((values) => save.mutate(toTermBody(values)));
  const fill = (count: number) => form.reset(splitYear(year.starts_on, year.ends_on, count), { keepDefaultValues: true });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconLayoutColumns}
      title={`Terms in ${year.name}`}
      description="Terms group school days for reports and the School calendar. They don't change which days are open."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="lg" disabled={save.isPending} onClick={submit}>
            {save.isPending ? "Saving…" : "Save terms"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Start from:</span>
            {[2, 3].map((n) => (
              <Button key={n} variant="outline" size="sm" onClick={() => fill(n)}>
                {n} terms
              </Button>
            ))}
          </div>
          {rows.fields.length === 0 && (
            <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">
              No terms. The year is one block until you add some.
            </p>
          )}
          {rows.fields.map((row, index) => (
            <fieldset key={row.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
              <legend className="sr-only">Term {index + 1}</legend>
              <FormTextField<TermsValues> name={`items.${index}.name`} label="Name" required />
              <FormTextField<TermsValues> name={`items.${index}.name_bn`} label="Name in Bangla" />
              <FormDateField<TermsValues> name={`items.${index}.starts_on`} label="From" required />
              <div className="flex items-end gap-2">
                <FormDateField<TermsValues> name={`items.${index}.ends_on`} label="To" required className="flex-1" />
                <Button variant="ghost" size="icon" className="mb-1" onClick={() => rows.remove(index)}>
                  <IconTrash />
                  <span className="sr-only">Remove term {index + 1}</span>
                </Button>
              </div>
            </fieldset>
          ))}
          {rows.fields.length < 6 && (
            <Button
              variant="outline"
              className="justify-self-start"
              onClick={() => {
                const last = form.getValues("items").at(-1);
                const next = last?.ends_on ? format(addDays(parseISO(last.ends_on), 1), "yyyy-MM-dd") : year.starts_on;
                rows.append({
                  name: `Term ${rows.fields.length + 1}`,
                  name_bn: "",
                  starts_on: next <= year.ends_on ? next : "",
                  ends_on: year.ends_on,
                });
              }}
            >
              <IconPlus />
              Add term
            </Button>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
