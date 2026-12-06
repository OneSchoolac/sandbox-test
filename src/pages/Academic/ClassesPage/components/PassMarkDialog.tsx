import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { setPassMarkLabel, type ApiInstituteSubject } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { passMarkOf } from "../../shared/school";
import { passMarkSchema, type PassMarkValues } from "../schema";

type PassMarkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: ApiInstituteSubject;
};

// A04.03 · subject "⋯" → Edit pass mark (interaction map; no separate frame).
export function PassMarkDialog({ open, onOpenChange, subject }: PassMarkDialogProps) {
  const form = useForm<PassMarkValues>({
    resolver: zodResolver(passMarkSchema),
    defaultValues: { passMark: subject.pass_mark_label ?? "" },
  });

  const save = useSchoolMutation({
    mutationFn: (values: PassMarkValues) => setPassMarkLabel(subject.id, values.passMark),
    invalidate: [schoolKeys.subjects],
    success: (_, values) => `${subject.name_en} pass mark is now ${values.passMark}`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, { pass_mark_label: "passMark" });
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Edit pass mark"
      description={`${subject.code} · ${subject.name_en}. The directory default is ${passMarkOf({ ...subject, pass_mark_label: null })}.`}
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextField<PassMarkValues>
          name="passMark"
          label="Pass mark for your institute"
          placeholder="33%"
          description="A percentage (33%) or marks out of the full marks (17 of 50)."
        />
      </FormProvider>
    </DialogShell>
  );
}
