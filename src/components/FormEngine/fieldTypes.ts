import type { FieldTypeId } from "@/types/formBuilder";
import {
  IconAlignLeft,
  IconAt,
  IconCalendar,
  IconCheckbox,
  IconCircleDot,
  IconCursorText,
  IconHash,
  IconPhone,
  IconPhoto,
  IconSelector,
  IconUpload,
} from "@tabler/icons-react";

/** Field types the current admission API accepts (`admissionFormCreationSchema`). */
export type LegacyFieldType =
  | "text"
  | "number"
  | "email"
  | "tel"
  | "date"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox";

export type FieldTypeMeta = {
  id: FieldTypeId;
  label: string;
  /** One-line hint in the "Add a field" picker (Figma 02.06). */
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Field has a list of choices (dropdown, radio, checkbox). */
  hasOptions: boolean;
  defaultPlaceholder?: string;
  /** Closest type in the current API; undefined when the API can't store it yet. */
  legacyType?: LegacyFieldType;
};

// Registry of every field type. Add a type here, then teach FieldControl and
// buildAnswerSchema about it; the builder, picker and preview pick it up.
export const fieldTypes: Record<FieldTypeId, FieldTypeMeta> = {
  text: {
    id: "text",
    label: "Text",
    description: "Short answer, like a name",
    icon: IconCursorText,
    hasOptions: false,
    defaultPlaceholder: "Type here",
    legacyType: "text",
  },
  longText: {
    id: "longText",
    label: "Long text",
    description: "Address or a few lines",
    icon: IconAlignLeft,
    hasOptions: false,
    defaultPlaceholder: "Type here",
    legacyType: "textarea",
  },
  number: {
    id: "number",
    label: "Number",
    description: "Registration no., GPA",
    icon: IconHash,
    hasOptions: false,
    defaultPlaceholder: "0",
    legacyType: "number",
  },
  date: {
    id: "date",
    label: "Date",
    description: "Date of birth",
    icon: IconCalendar,
    hasOptions: false,
    defaultPlaceholder: "DD / MM / YYYY",
    legacyType: "date",
  },
  dropdown: {
    id: "dropdown",
    label: "Dropdown",
    description: "One choice from a list",
    icon: IconSelector,
    hasOptions: true,
    defaultPlaceholder: "Choose one",
    legacyType: "select",
  },
  radio: {
    id: "radio",
    label: "Single choice",
    description: "Pick one, all options visible",
    icon: IconCircleDot,
    hasOptions: true,
    legacyType: "radio",
  },
  checkbox: {
    id: "checkbox",
    label: "Checkbox",
    description: "Yes or no, or several choices",
    icon: IconCheckbox,
    hasOptions: true,
    legacyType: "checkbox",
  },
  phone: {
    id: "phone",
    label: "Phone",
    description: "Bangladeshi mobile number",
    icon: IconPhone,
    hasOptions: false,
    defaultPlaceholder: "1XXX-XXXXXX",
    legacyType: "tel",
  },
  email: {
    id: "email",
    label: "Email",
    description: "Checked for a valid address",
    icon: IconAt,
    hasOptions: false,
    defaultPlaceholder: "name@example.com",
    legacyType: "email",
  },
  photo: {
    id: "photo",
    label: "Photo",
    description: "Passport-size photo",
    icon: IconPhoto,
    hasOptions: false,
    defaultPlaceholder: "Upload photo",
  },
  file: {
    id: "file",
    label: "File upload",
    description: "Certificates and marksheets",
    icon: IconUpload,
    hasOptions: false,
    defaultPlaceholder: "Upload file",
  },
};

/** Order shown in pickers (matches Figma 02.06, radio added after checkbox). */
export const pickerOrder: FieldTypeId[] = [
  "text",
  "longText",
  "number",
  "date",
  "dropdown",
  "checkbox",
  "radio",
  "phone",
  "email",
  "photo",
  "file",
];
