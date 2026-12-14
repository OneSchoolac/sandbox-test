import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import type { AdmissionFormDefinition, FormLevel } from "@/types/formBuilder";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import type { NewFormSource } from "../store";
import { levelMeta } from "../templates";

const levels = Object.keys(levelMeta) as [FormLevel, ...FormLevel[]];

const newFormSchema = z
  .object({
    name: z.string().trim().min(3, "Give the form a name"),
    source: z.enum(["blank", "copy", "board"]),
    copyFromId: z.string(),
    level: z.enum(levels),
    purpose: z.enum(["admission", "readmission"]),
    versionShift: z.boolean(),
  })
  .refine((values) => values.source !== "copy" || values.copyFromId, {
    path: ["copyFromId"],
    message: "Choose the form to copy",
  });

type NewFormValues = z.infer<typeof newFormSchema>;

const sourceOptions: ChoiceOption<NewFormSource>[] = [
  {
    value: "blank",
    title: "Blank form",
    description: "Start with the 4 standard sections, no fields",
  },
  {
    value: "copy",
    title: "Copy a form",
    description: "Duplicate an existing form and edit it",
  },
  {
    value: "board",
    title: "Board template",
    description: "Fields most Bangladeshi institutes of the level ask for",
  },
];

const purposeOptions: ChoiceOption<"admission" | "readmission">[] = [
  {
    value: "admission",
    title: "Admission",
    description: "New applicants, on the public admission page",
  },
  {
    value: "readmission",
    title: "Re-admission",
    description:
      "Current students moving up (পুনঃভর্তি), found by student ID + mobile",
  },
];

const levelOptions = levels.map((level) => ({
  value: level,
  label: levelMeta[level].label,
}));

type NewFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  forms: AdmissionFormDefinition[];
  onCreate: (values: NewFormValues) => void;
  creating?: boolean;
};

// Figma 02.02 · "New form" → new admission form.
export function NewFormDialog({
  open,
  onOpenChange,
  forms,
  onCreate,
  creating = false,
}: NewFormDialogProps) {
  const form = useForm<NewFormValues>({
    resolver: zodResolver(newFormSchema),
    defaultValues: {
      name: "",
      source: "blank",
      copyFromId: "",
      level: "school",
      purpose: "admission",
      versionShift: false,
    },
  });
  const source = form.watch("source");

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="New admission form"
      description="Start blank or from a form you already have. It stays a draft until you publish it."
      onSubmit={form.handleSubmit(onCreate)}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={creating}>
            {creating ? "Creating…" : "Create draft"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <FormTextField<NewFormValues>
            name="name"
            label="Form name"
            placeholder="e.g. Class 6 Admission 2027"
          />
          <div className="grid gap-2">
            <span className="text-sm font-semibold">Used for</span>
            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <ChoiceCards
                  aria-label="Used for"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={purposeOptions}
                  className="sm:grid-cols-2"
                />
              )}
            />
          </div>
          <div className="grid gap-2">
            <span className="text-sm font-semibold">Start from</span>
            <FormField
              control={form.control}
              name="source"
              render={({ field }) => (
                <ChoiceCards
                  aria-label="Start from"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={sourceOptions}
                  className="sm:grid-cols-3"
                />
              )}
            />
          </div>
          {source === "copy" && (
            <FormSelectField<NewFormValues>
              name="copyFromId"
              label="Form to copy"
              placeholder="Choose a form"
              options={forms.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
            />
          )}
          <FormSelectField<NewFormValues>
            name="level"
            label="Level"
            options={levelOptions}
          />
          {source === "board" && (
            <FormField
              control={form.control}
              name="versionShift"
              render={({ field }) => (
                <CheckboxField
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Ask for version and shift"
                  description="For institutes that run Bangla and English versions or morning and day shifts."
                />
              )}
            />
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}

export type { NewFormValues };
