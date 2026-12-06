import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { createAcademicYear, makeYearCurrent } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { yearSchema, type YearValues } from "../schema";

type YearDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Sections, rolls and promotions belong to an academic year, so a new
 * institute sets one up first. Not a Figma frame: the API needs it
 * (docs/prd/dashboard/06-academic.md §API integration).
 */
export function YearDialog({ open, onOpenChange }: YearDialogProps) {
  const thisYear = new Date().getFullYear();
  const form = useForm<YearValues>({
    resolver: zodResolver(yearSchema),
    defaultValues: {
      name: String(thisYear),
      starts_on: `${thisYear}-01-01`,
      ends_on: `${thisYear}-12-31`,
    },
  });

  const create = useSchoolMutation({
    mutationFn: async (values: YearValues) => {
      const year = await createAcademicYear(values);
      return makeYearCurrent(year.id);
    },
    invalidate: [schoolKeys.all],
    success: (year) => `${year.name} is now the current academic year`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Set up the academic year"
      description="Sections, rolls and promotions belong to an academic year. You can add next year later."
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={create.isPending}>
            {create.isPending ? "Saving…" : "Save year"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormTextField<YearValues> name="name" label="Name" placeholder="e.g. 2027" />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<YearValues> name="starts_on" label="Starts" type="date" />
            <FormTextField<YearValues> name="ends_on" label="Ends" type="date" />
          </div>
        </div>
      </FormProvider>
    </DialogShell>
  );
}
