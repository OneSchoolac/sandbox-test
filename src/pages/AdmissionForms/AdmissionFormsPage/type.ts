import type { FormFieldDef, FormSectionDef } from "@/types/formBuilder";

/** Which overlay is open on the Admission Forms page (Figma 02.01 – 02.08). */
export type FormsDialog =
  | { kind: "new" | "preview" | "publish" | "archive" | "assign" }
  | { kind: "pickType"; sectionId: string }
  | { kind: "field"; sectionId: string; field: FormFieldDef; isNew: boolean }
  | { kind: "section"; section?: FormSectionDef };

export type OpenDialog = (dialog: FormsDialog) => void;
