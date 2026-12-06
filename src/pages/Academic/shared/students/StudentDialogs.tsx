import type { ApiEnrollment, ApiStudent } from "@/api/services/schoolService";
import type { ClassStructure } from "../school";
import type { DialogState } from "../useDialogState";
import {
  EnrollmentStatusDialog,
  type EnrollmentAction,
} from "./EnrollmentStatusDialog";
import { StudentEditDialog } from "./StudentEditDialog";
import { StudentFormDialog } from "./StudentFormDialog";
import { RollNumberDialog } from "./RollNumberDialog";

export type StudentDialog =
  | { kind: "add"; classId?: string }
  | { kind: "edit"; student: ApiStudent; photoUrl?: string | null }
  | { kind: "roll"; student: ApiStudent; enrollment: ApiEnrollment }
  | {
      kind: "enrollment";
      student: ApiStudent;
      enrollment: ApiEnrollment;
      action: EnrollmentAction;
    };

type StudentDialogsProps = {
  state: DialogState<StudentDialog>;
  structure: ClassStructure;
};

/** Renders the open student overlay (add, edit, transfer / graduate / re-enroll). */
export function StudentDialogs({ state, structure }: StudentDialogsProps) {
  const { dialog, session, shared } = state;
  if (!dialog) return null;

  if (dialog.kind === "add") {
    return (
      <StudentFormDialog
        key={session}
        {...shared}
        structure={structure}
        defaultClassId={dialog.classId}
      />
    );
  }
  if (dialog.kind === "enrollment") {
    return (
      <EnrollmentStatusDialog
        key={session}
        {...shared}
        student={dialog.student}
        enrollment={dialog.enrollment}
        action={dialog.action}
      />
    );
  }
  if (dialog.kind === "roll") {
    return <RollNumberDialog key={session} {...shared} student={dialog.student} enrollment={dialog.enrollment} />;
  }
  return (
    <StudentEditDialog
      key={session}
      {...shared}
      student={dialog.student}
      photoUrl={dialog.photoUrl}
    />
  );
}
