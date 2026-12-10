import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { FormProvider, useForm } from "react-hook-form";
import { reportError } from "@/api/errors";
import { useCreateTemplate, useUpdateTemplate } from "@/api/hooks/useHolidayTemplates";
import type { HolidayTemplate, TemplateBody, TemplateLevel } from "@/api/services/holidayTemplateService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { levelOptions, templateSchema, type TemplateValues } from "../../shared";

type TemplateDialogProps = {
  /** Edit this list's details; create a new one when absent. */
  template?: HolidayTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const toBody = (v: TemplateValues): TemplateBody => ({
  name: v.name.trim(),
  year: Number(v.year),
  level: v.level as TemplateLevel,
  reference: v.reference.trim() || null,
  note: v.note.trim() || null,
});

/** Name, year and level of a national holiday list. */
export function TemplateDialog({ template, open, onOpenChange }: TemplateDialogProps) {
  const navigate = useNavigate();
  const form = useForm<TemplateValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: template?.name ?? "",
      year: String(template?.year ?? new Date().getFullYear() + 1),
      level: template?.level ?? "secondary",
      reference: template?.reference ?? "",
      note: template?.note ?? "",
    },
  });
  const onError = (err: unknown) => {
    reportError(err, form);
    return true;
  };
  const create = useCreateTemplate({
    onSuccess: (t) => {
      onOpenChange(false);
      navigate({ to: "/holiday-templates/$templateId", params: { templateId: t.id } });
    },
    onError,
  });
  const update = useUpdateTemplate(template?.id ?? "", { onSuccess: () => onOpenChange(false), onError });
  const pending = create.isPending || update.isPending;
  const submit = form.handleSubmit((v) => (template ? update.mutate(toBody(v)) : create.mutate(toBody(v))));

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={template ? "Edit list details" : "New holiday list"}
      description="One list per year and school level, e.g. the Ministry of Education's list for secondary schools."
      onSubmit={submit}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : template ? "Save" : "Create"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-4">
          <FormTextField<TemplateValues> name="name" label="Name" required placeholder="MoE secondary holidays 2027" />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormTextField<TemplateValues> name="year" label="Year" required inputMode="numeric" />
            <FormSelectField<TemplateValues> name="level" label="Level" required options={levelOptions} />
          </div>
          <FormTextField<TemplateValues> name="reference" label="Notice / memo no." placeholder="Optional" />
          <FormTextField<TemplateValues> name="note" label="Note" placeholder="Optional" />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
