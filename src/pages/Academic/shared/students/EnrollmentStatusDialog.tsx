import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  setEnrollmentStatus,
  type ApiEnrollment,
  type ApiStudent,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowBackUp, IconSchool, IconTransfer } from "@tabler/icons-react";
import { format } from "date-fns";
import { FormProvider, useForm } from "react-hook-form";
import { enrollmentEndSchema, type EnrollmentEndValues } from "../schema";
import { fullName } from "../school";

/** What the dialog does to the placement. */
export type EnrollmentAction = "transferred" | "completed" | "enrolled";

type EnrollmentStatusDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: ApiStudent;
  enrollment: ApiEnrollment;
  action: EnrollmentAction;
};

const copy: Record<
  EnrollmentAction,
  { title: string; description: string; confirm: string; done: string }
> = {
  transferred: {
    title: "Mark as transferred",
    description:
      "They leave their section and move to the Transferred tab. Their profile, results and class history are kept.",
    confirm: "Mark as transferred",
    done: "is marked as transferred",
  },
  completed: {
    title: "Mark as graduated",
    description:
      "They finished school here and move to the Alumni tab. Their profile, results and class history are kept.",
    confirm: "Mark as graduated",
    done: "is now an alumnus",
  },
  enrolled: {
    title: "Re-enroll student",
    description:
      "They go back to their last section as a current student, if it still has a free seat.",
    confirm: "Re-enroll",
    done: "is a current student again",
  },
};

// A02.01 row actions → transfer out, graduate, or undo either.
export function EnrollmentStatusDialog({
  open,
  onOpenChange,
  student,
  enrollment,
  action,
}: EnrollmentStatusDialogProps) {
  const text = copy[action];
  const form = useForm<EnrollmentEndValues>({
    resolver: zodResolver(enrollmentEndSchema),
    defaultValues: { endedOn: format(new Date(), "yyyy-MM-dd") },
  });

  const save = useSchoolMutation({
    mutationFn: (values: EnrollmentEndValues) =>
      setEnrollmentStatus(student.id, enrollment.id, {
        status: action,
        ended_on: action === "enrolled" ? null : values.endedOn,
      }),
    invalidate: [schoolKeys.students, ["school", "sections"]],
    success: () => `${fullName(student)} ${text.done}`,
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form, { ended_on: "endedOn" });
      return true;
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={
        action === "enrolled"
          ? IconArrowBackUp
          : action === "completed"
            ? IconSchool
            : IconTransfer
      }
      title={text.title}
      description={`${fullName(student)}. ${text.description}`}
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
            {save.isPending ? "Saving…" : text.confirm}
          </Button>
        </>
      }
    >
      {action !== "enrolled" && (
        <FormProvider {...form}>
          <FormTextField<EnrollmentEndValues>
            name="endedOn"
            type="date"
            label={action === "completed" ? "Graduated on" : "Left on"}
          />
        </FormProvider>
      )}
    </DialogShell>
  );
}
