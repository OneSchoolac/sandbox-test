export const classesTabs = ["classes", "subjects"] as const;

export type ClassesTab = (typeof classesTabs)[number];

export type ClassesSearch = { tab?: ClassesTab };

/** Subjects are referenced by their directory id (`subject_id`). */
export type ClassesDialog =
  | { kind: "year" }
  | { kind: "department"; id?: string }
  | { kind: "deleteDepartment"; id: string }
  | { kind: "class"; departmentId?: string }
  | { kind: "classSubjects"; classId: string }
  | { kind: "classSections"; classId: string }
  | { kind: "pick" }
  | { kind: "passMark"; subjectId: string }
  | { kind: "manageSubjectClasses"; subjectId: string }
  | { kind: "removeSubject"; subjectId: string };
