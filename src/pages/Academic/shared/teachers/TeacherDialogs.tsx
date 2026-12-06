import { reportError } from "@/api/errors";
import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  createTeacherAccount,
  listTeacherAssignments,
  updateTeacher,
  type ApiTeacher,
  type TeacherStatus,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog } from "../ConfirmDialog";
import type { ClassStructure } from "../school";
import type { DialogState } from "../useDialogState";
import { AssignSubjectsDialog } from "./AssignSubjectsDialog";
import { ClassTeacherDialog } from "./ClassTeacherDialog";
import { LeaveDialog } from "./LeaveDialog";
import { TeacherFormDialog } from "./TeacherFormDialog";

export type TeacherDialog =
  | { kind: "add" }
  | { kind: "assign"; teacher: ApiTeacher }
  | { kind: "classTeacher"; teacher: ApiTeacher }
  | {
      kind: "status";
      teacher: ApiTeacher;
      status: Exclude<TeacherStatus, "active">;
    }
  | { kind: "login"; teacher: ApiTeacher };

type TeacherDialogsProps = {
  state: DialogState<TeacherDialog>;
  structure: ClassStructure;
  /** Only the Add teacher dialog needs these. */
  freeSeats?: number | null;
  nextEmployeeNumber?: string;
};

/** Renders the open teacher overlay. */
export function TeacherDialogs({
  state,
  structure,
  freeSeats = null,
  nextEmployeeNumber = "",
}: TeacherDialogsProps) {
  const setStatus = useSchoolMutation({
    mutationFn: ({
      teacher,
      status,
    }: {
      teacher: ApiTeacher;
      status: TeacherStatus;
    }) => updateTeacher(teacher.id, { employment_status: status }),
    invalidate: [schoolKeys.teachers, schoolKeys.sections(structure.year?.id)],
    success: (teacher, { status }) =>
      status === "former"
        ? `${teacher.name} was marked as left · 1 seat freed`
        : `${teacher.name} is back from leave`,
  });

  const { dialog, session, shared } = state;
  if (!dialog) return null;

  switch (dialog.kind) {
    case "add":
      return (
        <TeacherFormDialog
          key={session}
          {...shared}
          structure={structure}
          freeSeats={freeSeats}
          nextEmployeeNumber={nextEmployeeNumber}
        />
      );
    case "assign":
      return (
        <AssignDialogLoader
          key={session}
          {...shared}
          teacher={dialog.teacher}
          structure={structure}
        />
      );
    case "classTeacher":
      return (
        <ClassTeacherDialog
          key={session}
          {...shared}
          teacher={dialog.teacher}
          structure={structure}
        />
      );
    case "login":
      return (
        <AddLoginDialog key={session} {...shared} teacher={dialog.teacher} />
      );
    case "status": {
      const { teacher, status } = dialog;
      if (status === "leave")
        return <LeaveDialog key={session} {...shared} teacher={teacher} />;
      return (
        <ConfirmDialog
          key={session}
          {...shared}
          title={`Mark ${teacher.name} as left?`}
          description="This frees 1 teacher seat. Their class-subjects and class-teacher duty become unassigned. Entered marks and the service record are kept."
          confirmLabel="Mark as left"
          onConfirm={() => setStatus.mutate({ teacher, status })}
        />
      );
    }
  }
}

/** Loads the teacher's current assignments, then opens the editor. */
function AssignDialogLoader(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: ApiTeacher;
  structure: ClassStructure;
}) {
  const assignments = useQuery({
    queryKey: schoolKeys.teacherAssignments(props.teacher.id),
    queryFn: () => listTeacherAssignments(props.teacher.id),
  });
  if (!assignments.data) return null;
  return (
    <AssignSubjectsDialog {...props} assignments={assignments.data.items} />
  );
}

const loginSchema = z.object({
  email: z.string().trim().email("Enter a real email address"),
});
type LoginValues = z.infer<typeof loginSchema>;

/** POST /teachers/{id}/account — a teacher profile can get a login later. */
function AddLoginDialog({
  open,
  onOpenChange,
  teacher,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: ApiTeacher;
}) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: teacher.email ?? "" },
  });
  const save = useSchoolMutation({
    mutationFn: (values: LoginValues) =>
      createTeacherAccount(teacher.id, values.email),
    invalidate: [schoolKeys.teachers, ["users"]],
    success: (_, values) => `A sign-in link was sent to ${values.email}`,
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
      title="Create teacher login"
      description={`${teacher.name} gets a sign-in link. Same password rules as all users.`}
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
            {save.isPending ? "Sending…" : "Create login"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextField<LoginValues>
          name="email"
          label="Sign-in email"
          type="email"
        />
      </FormProvider>
    </DialogShell>
  );
}
