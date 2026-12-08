import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { updateTeacher, type ApiTeacher } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconBeach } from "@tabler/icons-react";
import { format } from "date-fns";
import { FormProvider, useForm } from "react-hook-form";
import { leaveSchema, type LeaveValues } from "../schema";

type LeaveDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: ApiTeacher;
};

// A03.01 row "⋯" → Mark on leave. The leave period counts toward "Leave this
// year"; class-subjects and class-teacher duty stay with the teacher.
export function LeaveDialog({ open, onOpenChange, teacher }: LeaveDialogProps) {
  const form = useForm<LeaveValues>({
    resolver: zodResolver(leaveSchema),
    defaultValues: { startsOn: format(new Date(), "yyyy-MM-dd"), reason: "" },
  });

  const save = useSchoolMutation({
    mutationFn: (values: LeaveValues) =>
      updateTeacher(teacher.id, {
        employment_status: "leave",
        leave_starts_on: values.startsOn,
        leave_reason: values.reason || null,
      }),
    invalidate: [schoolKeys.teachers],
    success: (saved) => `${saved.name} is marked on leave`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, {
        leave_starts_on: "startsOn",
        leave_reason: "reason",
      });
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconBeach}
      title={`Mark ${teacher.name} on leave`}
      description="They keep their class-subjects and class-teacher duty while away. Arrange cover if needed; mark them back when they return."
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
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
            {save.isPending ? "Saving…" : "Mark on leave"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-4">
          <FormTextField<LeaveValues>
            name="startsOn"
            type="date"
            label="Leave starts"
          />
          <FormTextareaField<LeaveValues>
            name="reason"
            label="Reason (optional)"
            maxLength={500}
            placeholder="e.g. Medical leave"
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
