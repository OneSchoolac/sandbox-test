export type SubjectLevel = "primary" | "secondary" | "higher-secondary";

export type SubjectType = "compulsory" | "group" | "fourth" | "optional";

export type SubjectGroup = "common" | "science" | "business" | "humanities";

export type Subject = {
  /** API id; absent on rows parsed from a CSV that aren't saved yet. */
  id?: string;
  /** Board subject code; unique and locked while any institute uses it. */
  code: string;
  name: string;
  nameBn: string;
  level: SubjectLevel;
  group: SubjectGroup;
  type: SubjectType;
  fullMarks: number;
  /** Default pass mark; admins can change it per exam. */
  passMark: number;
  /** Practical part out of fullMarks; 0 = no practical. */
  practicalMarks: number;
  /** Number of institutes using the subject; 0 means it can be removed. */
  usedBy: number;
};

/** Usage tab on the subjects table. */
export type UsageFilter = "all" | "in-use" | "unused";

/** Which overlay is open on the Subjects page (Figma 03.02 – 03.06). */
export type SubjectsDialog =
  | { kind: "add" | "import" }
  | { kind: "edit" | "remove" | "usage"; id: string };
