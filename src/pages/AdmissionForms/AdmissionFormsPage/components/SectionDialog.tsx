import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import type { FormSectionDef, LocalizedText } from "@/types/formBuilder";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconTrash } from "@tabler/icons-react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";

const sectionSchema = z.object({
  en: z.string().trim().min(1, "Name the section"),
  bn: z.string().trim(),
});

type SectionValues = z.infer<typeof sectionSchema>;

type SectionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section?: FormSectionDef;
  onSave: (title: LocalizedText) => void;
  onDelete: () => void;
};

// Add / rename a section. Not in the design; a minimal dialog in the same style
// so "+ Add section" works and steps can be renamed.
export function SectionDialog({
  open,
  onOpenChange,
  section,
  onSave,
  onDelete,
}: SectionDialogProps) {
  const form = useForm<SectionValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: { en: section?.title.en ?? "", bn: section?.title.bn ?? "" },
  });
  const canDelete = section && section.fields.length === 0;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={section ? "Rename section" : "Add section"}
      description="Each section is one step for applicants."
      onSubmit={form.handleSubmit((values) =>
        onSave({ en: values.en, bn: values.bn || undefined })
      )}
      footer={
        <>
          {section && (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive sm:mr-auto"
              disabled={!canDelete}
              title={canDelete ? undefined : "Move or delete its fields first"}
              onClick={onDelete}
            >
              <IconTrash />
              Delete section
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg">
            {section ? "Save" : "Add section"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormTextField<SectionValues>
            name="en"
            label="Section name (English)"
          />
          <FormTextField<SectionValues>
            name="bn"
            label="Section name (Bangla)"
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
