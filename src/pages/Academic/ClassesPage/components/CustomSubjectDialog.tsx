import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  createCustomSubject,
  type CustomSubjectBody,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { subjectLevelLabels } from "../../shared/school";
import { customSubjectSchema, type CustomSubjectValues } from "../schema";

const levelOptions = Object.entries(subjectLevelLabels).map(
  ([value, label]) => ({ value, label })
);
const curriculumOptions = [
  { value: "nctb", label: "General (NCTB)" },
  { value: "madrasah", label: "Madrasah" },
  { value: "english_medium", label: "English medium" },
];

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

/** A04.05 · The institute's own subject (PRD 11 step 6): only this school sees it.
 * Add it to classes afterwards from the class's subject plan. */
export function CustomSubjectDialog({ open, onOpenChange }: Props) {
  const form = useForm<CustomSubjectValues>({
    resolver: zodResolver(customSubjectSchema),
    defaultValues: {
      code: "",
      name: "",
      nameBn: "",
      level: "pre_primary",
      curriculum: "nctb",
      fullMarks: "100",
      passMark: "33",
    },
  });
  const save = useSchoolMutation({
    mutationFn: createCustomSubject,
    invalidate: [schoolKeys.subjects, schoolKeys.directory],
    success: (s) => `${s.name_en} was created`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, {
        name_bn: "nameBn",
        full_marks: "fullMarks",
        pass_mark: "passMark",
      });
      return true;
    },
  });
  const submit = (v: CustomSubjectValues) =>
    save.mutate({
      code: v.code,
      name: v.name,
      name_bn: v.nameBn || null,
      level: v.level.replace("_", "-") as CustomSubjectBody["level"],
      curriculum: v.curriculum,
      full_marks: Number(v.fullMarks),
      pass_mark: Number(v.passMark),
    });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Create your own subject"
      description="For subjects the directory doesn't have, like a KG “Rhymes” class or a Cambridge subject. Only your school sees it."
      onSubmit={form.handleSubmit(submit)}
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
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Creating…" : "Create subject"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <FormTextField<CustomSubjectValues>
              name="code"
              label="Code"
              placeholder="X01"
            />
            <FormTextField<CustomSubjectValues>
              name="name"
              label="Name"
              placeholder="e.g. Rhymes and Stories"
            />
          </div>
          <FormTextField<CustomSubjectValues>
            name="nameBn"
            label="Name in Bangla (optional)"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelectField<CustomSubjectValues>
              name="level"
              label="Level"
              options={levelOptions}
            />
            <FormSelectField<CustomSubjectValues>
              name="curriculum"
              label="Curriculum"
              options={curriculumOptions}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormTextField<CustomSubjectValues>
              name="fullMarks"
              label="Full marks"
              inputMode="numeric"
            />
            <FormTextField<CustomSubjectValues>
              name="passMark"
              label="Pass mark"
              inputMode="numeric"
            />
          </div>
        </div>
      </FormProvider>
    </DialogShell>
  );
}
