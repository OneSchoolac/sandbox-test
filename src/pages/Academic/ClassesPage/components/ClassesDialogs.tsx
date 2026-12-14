import { schoolKeys, useInstituteSubjects, useSchoolMutation } from "@/api/hooks/useSchool";
import { deleteDepartment, removeSubject } from "@/api/services/schoolService";
import { ConfirmDialog } from "../../shared/ConfirmDialog";
import type { ClassStructure } from "../../shared/school";
import type { DialogState } from "../../shared/useDialogState";
import type { ClassesDialog } from "../type";
import { ClassDialog } from "./ClassDialog";
import { ClassSubjectsSheet } from "./ClassSubjectsSheet";
import { EditSectionsDialog } from "./EditSectionsDialog";
import { DepartmentDialog } from "./DepartmentDialog";
import { PassMarkDialog } from "./PassMarkDialog";
import { ManageSubjectClassesDialog } from "./ManageSubjectClassesDialog";
import { PickSubjectsDialog } from "./PickSubjectsDialog";
import { CustomSubjectDialog } from "./CustomSubjectDialog";
import { YearDialog } from "./YearDialog";

type ClassesDialogsProps = {
  state: DialogState<ClassesDialog>;
  structure: ClassStructure;
};

/** Renders the open Classes & Subjects overlay. */
export function ClassesDialogs({ state, structure }: ClassesDialogsProps) {
  const subjects = useInstituteSubjects();
  const removeDepartment = useSchoolMutation({
    mutationFn: (id: string) => deleteDepartment(id),
    invalidate: [schoolKeys.departments],
    success: () => "The department was deleted",
  });
  const dropSubject = useSchoolMutation({
    mutationFn: (id: string) => removeSubject(id),
    invalidate: [schoolKeys.subjects],
    success: () => "The subject was removed",
  });

  const { dialog, session, shared } = state;
  if (!dialog) return null;

  switch (dialog.kind) {
    case "year":
      return <YearDialog key={session} {...shared} />;
    case "department": {
      const department = structure.departments.find((item) => item.id === dialog.id);
      if (dialog.id && !department) return null;
      return (
        <DepartmentDialog key={session} {...shared} structure={structure} department={department} />
      );
    }
    case "deleteDepartment": {
      const department = structure.departments.find((item) => item.id === dialog.id);
      if (!department) return null;
      return (
        <ConfirmDialog
          key={session}
          {...shared}
          title={`Delete ${department.name}?`}
          description="The department has no classes, so nothing else changes."
          confirmLabel="Delete department"
          onConfirm={() => removeDepartment.mutate(department.id)}
        />
      );
    }
    case "class":
      return (
        <ClassDialog
          key={session}
          {...shared}
          structure={structure}
          departmentId={dialog.departmentId}
        />
      );
    case "classSubjects": {
      const row = structure.classes.find((item) => item.id === dialog.classId);
      if (!row) return null;
      return <ClassSubjectsSheet key={session} {...shared} row={row} structure={structure} />;
    }
    case "classSections": {
      const row = structure.classes.find((item) => item.id === dialog.classId);
      if (!row) return null;
      return <EditSectionsDialog key={session} {...shared} row={row} structure={structure} />;
    }
    case "pick":
      return <PickSubjectsDialog key={session} {...shared} />;
    case "customSubject":
      return <CustomSubjectDialog key={session} {...shared} />;
    case "passMark": {
      const subject = subjects.data?.items.find((item) => item.id === dialog.subjectId);
      if (!subject) return null;
      return <PassMarkDialog key={session} {...shared} subject={subject} />;
    }
    case "manageSubjectClasses": {
      const subject = subjects.data?.items.find((item) => item.id === dialog.subjectId);
      if (!subject) return null;
      return (
        <ManageSubjectClassesDialog
          key={session}
          {...shared}
          subject={subject}
          structure={structure}
        />
      );
    }
    case "removeSubject": {
      const subject = subjects.data?.items.find((item) => item.id === dialog.subjectId);
      if (!subject) return null;
      return (
        <ConfirmDialog
          key={session}
          {...shared}
          title={`Remove ${subject.name_en}?`}
          description="No marks have been entered for it yet. It leaves your classes and teacher assignments; you can pick it from the directory again."
          confirmLabel="Remove subject"
          onConfirm={() => dropSubject.mutate(subject.id)}
        />
      );
    }
  }
}
