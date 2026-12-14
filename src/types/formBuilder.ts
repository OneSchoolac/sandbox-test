// Admission form definition model. Shared by the Owner form builder, the
// institute admin (who picks a form) and the applicant-facing renderer
// (src/components/FormEngine). It is a superset of the current API contract
// (`admissionFormCreationSchema`); see FormEngine/legacyAdapter.ts.

export type Locale = "en" | "bn";

/** Text shown to applicants; Bangla is optional and falls back to English. */
export type LocalizedText = { en: string; bn?: string };

export const fieldTypeIds = [
  "text",
  "longText",
  "number",
  "date",
  "dropdown",
  "radio",
  "checkbox",
  "phone",
  "email",
  "photo",
  "file",
] as const;

export type FieldTypeId = (typeof fieldTypeIds)[number];

export type FieldOption = {
  id: string;
  /** Stored answer; stays stable when the label is renamed. */
  value: string;
  label: LocalizedText;
};

/** Extra rules on top of the type's own checks. All optional. */
export type FieldValidation = {
  /** number: smallest / largest value. */
  min?: number;
  max?: number;
  /** text-like: length limits. */
  minLength?: number;
  maxLength?: number;
  /** text-like: regular expression the answer must match. */
  pattern?: string;
  patternMessage?: string;
  /** photo / file: size limit and accepted MIME types or extensions. */
  maxSizeMB?: number;
  accept?: string[];
};

/** Show a field only when another answer matches (e.g. Group when class ≥ 9). */
export type FieldCondition = {
  fieldKey: string;
  operator: "equals" | "notEquals" | "in" | "notEmpty";
  value?: string | string[];
};

export type FormFieldDef = {
  id: string;
  /** Answer key sent to the API; unique within a form and stable once published. */
  key: string;
  type: FieldTypeId;
  label: LocalizedText;
  placeholder?: LocalizedText;
  help?: LocalizedText;
  required: boolean;
  /** Two half-width fields share a row on wide screens. */
  width: "full" | "half";
  /** dropdown / radio / checkbox choices. */
  options?: FieldOption[];
  /** checkbox: several choices instead of a single yes/no. */
  multiple?: boolean;
  validation?: FieldValidation;
  /** Classes the field applies to ("Show for"); empty or missing = all classes. */
  showForClasses?: string[];
  showWhen?: FieldCondition;
  defaultValue?: string;
};

export type FormSectionDef = {
  id: string;
  title: LocalizedText;
  /** Short name for step chips ("Student"); falls back to the title. */
  stepLabel?: LocalizedText;
  description?: LocalizedText;
  fields: FormFieldDef[];
};

export type FormLevel =
  | "primary"
  | "school"
  | "college"
  | "school-college"
  | "madrasah"
  | "english-medium";

export type FormStatus = "draft" | "published" | "archived";

export type FormSettings = {
  /** "steps": one section per step (Figma 02.03); "single-page": everything at once. */
  layout: "steps" | "single-page";
  columns: 1 | 2;
  languages: Locale[];
  /** Application fee in BDT, if the institute charges one. */
  applicationFee?: number;
};

export type FormAssignment = {
  instituteId: string;
  institute: string;
  classes: string[];
  isOpen: boolean;
};

export type AdmissionFormDefinition = {
  id: string;
  name: string;
  level: FormLevel;
  status: FormStatus;
  /** "custom" forms are built for a single institute. */
  kind: "standard" | "custom";
  /** Re-admission forms are for current students (PRD 12 §4.5). */
  purpose?: "admission" | "readmission";
  ownerInstituteId?: string;
  /** Last published version; 0 when never published. */
  version: number;
  sections: FormSectionDef[];
  /** Sections as of the last publish, used to show what changed. */
  publishedSections?: FormSectionDef[];
  settings: FormSettings;
  assignedInstituteIds: string[];
  /** Per institute: the classes it uses the form for and whether it's open. */
  assignments?: FormAssignment[];
  applicationsThisSession: number;
  /** Field count from the API list, where `sections` isn't loaded. */
  fieldsCount?: number;
  /** ISO timestamp of the last edit. */
  updatedAt: string;
};
