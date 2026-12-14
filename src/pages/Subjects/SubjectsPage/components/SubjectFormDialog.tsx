import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertTriangle } from "@tabler/icons-react";
import { FormProvider, useForm } from "react-hook-form";
import type { z } from "zod";
import {
  curriculumLabels,
  groupLabels,
  levelLabels,
  practicalOptions,
  typeLabels,
} from "../data";
import { optionsOf, subjectSchema } from "../schema";
import { reportError } from "@/api/errors";
import { isCodeTaken, useAddSubject, useSubjects, useUpdateSubject } from "../store";
import type { Subject } from "../type";

type SubjectValues = z.infer<typeof subjectSchema>;

type SubjectFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing. */
  subject?: Subject;
};

/** API field → form field, for server-side field errors. */
const fieldMap = {
  full_marks: "fullMarks",
  pass_mark: "passMark",
  practical_marks: "practicalMarks",
  name_bn: "nameBn",
} as const;

// Figma 03.02 · Add subject / 03.03 · Edit subject (code locked while in use).
export function SubjectFormDialog({
  open,
  onOpenChange,
  subject,
}: SubjectFormDialogProps) {
  const editing = !!subject;
  const subjects = useSubjects();
  const add = useAddSubject();
  const update = useUpdateSubject(subject?.id ?? "");
  const saving = add.isPending || update.isPending;
  const locked = (subject?.usedBy ?? 0) > 0;
  const form = useForm<SubjectValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      code: subject?.code ?? "",
      name: subject?.name ?? "",
      nameBn: subject?.nameBn ?? "",
      level: subject?.level ?? "secondary",
      group: subject?.group ?? "common",
      type: subject?.type ?? "compulsory",
      curriculum: subject?.curriculum ?? "nctb",
      fullMarks: String(subject?.fullMarks ?? 100),
      passMark: String(subject?.passMark ?? 33),
      practicalMarks: String(subject?.practicalMarks ?? 0),
    },
  });

  const submit = (values: SubjectValues) => {
    const codeChanged =
      values.code.toLowerCase() !== subject?.code.toLowerCase();
    if (codeChanged && isCodeTaken(values.code, subjects)) {
      form.setError("code", {
        message: `Code ${values.code} is already taken`,
      });
      return;
    }
    const save = editing ? update : add;
    save.mutate(
      {
      code: values.code.toUpperCase(),
      name: values.name,
      nameBn: values.nameBn,
      level: values.level,
      group: values.group,
      type: values.type,
      curriculum: values.curriculum,
      fullMarks: Number(values.fullMarks),
      passMark: Number(values.passMark),
      practicalMarks: Number(values.practicalMarks),
      usedBy: subject?.usedBy ?? 0,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => reportError(err, form, fieldMap),
      }
    );
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={editing ? "Edit subject" : "Add subject"}
      description={
        editing
          ? `${subject.name} · code ${subject.code}`
          : "New subjects show up for every institute admin to pick."
      }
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
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Add subject"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          {locked && (
            <p
              className={cn(
                "flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm",
                toneClass.warning
              )}
            >
              <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
              Used by {subject?.usedBy} institutes. Name changes show for all of
              them right away. The code can’t change while the subject is in
              use.
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <FormTextField<SubjectValues>
              name="code"
              label="Code"
              placeholder="e.g. 147"
              readOnly={locked}
              description={locked ? "Locked while in use" : undefined}
            />
            <FormTextField<SubjectValues>
              name="name"
              label="Name (English)"
              placeholder="e.g. Physical Education"
            />
          </div>
          <FormTextField<SubjectValues>
            name="nameBn"
            label="Name (Bangla)"
            placeholder="যেমন: শারীরিক শিক্ষা"
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <FormSelectField<SubjectValues>
              name="level"
              label="Level"
              options={optionsOf(levelLabels)}
            />
            <FormSelectField<SubjectValues>
              name="group"
              label="Group"
              options={optionsOf(groupLabels)}
            />
            <FormSelectField<SubjectValues>
              name="type"
              label="Type"
              options={optionsOf(typeLabels)}
            />
            <FormSelectField<SubjectValues>
              name="curriculum"
              label="Curriculum"
              options={optionsOf(curriculumLabels)}
            />
            <FormTextField<SubjectValues>
              name="fullMarks"
              label="Full marks"
              type="number"
            />
            <FormTextField<SubjectValues>
              name="passMark"
              label="Default pass mark"
              type="number"
              description="Admins can change it per exam."
            />
            <FormSelectField<SubjectValues>
              name="practicalMarks"
              label="Practical part"
              options={practicalOptions}
            />
          </div>
        </div>
      </FormProvider>
    </DialogShell>
  );
}
