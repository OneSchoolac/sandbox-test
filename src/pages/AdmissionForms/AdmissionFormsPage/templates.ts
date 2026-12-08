import { createId } from "@/components/FormEngine/utils";
import type {
  FieldTypeId,
  FormFieldDef,
  FormLevel,
  FormSectionDef,
  LocalizedText,
} from "@/types/formBuilder";

// Building blocks for admission forms: the 4 standard sections and the
// "Board template" (fields most Bangladeshi schools ask for), Figma 02.02.

export const levelMeta: Record<
  FormLevel,
  { label: string; classes: string[] }
> = {
  primary: {
    label: "Primary (Class 1–5)",
    classes: ["Class 1", "Class 2", "Class 3", "Class 4", "Class 5"],
  },
  school: {
    label: "School (Class 1–10)",
    classes: Array.from({ length: 10 }, (_, i) => `Class ${i + 1}`),
  },
  college: {
    label: "College (HSC)",
    classes: ["HSC 1st year", "HSC 2nd year"],
  },
  "school-college": {
    label: "School & College (Class 1–12)",
    classes: [
      ...Array.from({ length: 10 }, (_, i) => `Class ${i + 1}`),
      "HSC 1st year",
      "HSC 2nd year",
    ],
  },
};

/** "Show for" presets offered in the field drawer. */
export const audiencePresets: {
  id: string;
  label: string;
  classes: string[];
}[] = [
  { id: "primary", label: "Class 1–5", classes: levelMeta.primary.classes },
  {
    id: "junior",
    label: "Class 6–8",
    classes: ["Class 6", "Class 7", "Class 8"],
  },
  { id: "secondary", label: "Class 9–10", classes: ["Class 9", "Class 10"] },
  { id: "hsc", label: "HSC", classes: levelMeta.college.classes },
];

type FieldSeed = Omit<FormFieldDef, "id" | "width" | "required"> &
  Partial<Pick<FormFieldDef, "width" | "required">>;

const field = (seed: FieldSeed): FormFieldDef => ({
  id: createId("fld"),
  width: "half",
  required: false,
  ...seed,
});

const options = (...items: [string, string, string?][]) =>
  items.map(([value, en, bn]) => ({
    id: createId("opt"),
    value,
    label: { en, bn },
  }));

const text = (en: string, bn: string): LocalizedText => ({ en, bn });

export const standardSectionTitles: {
  title: LocalizedText;
  stepLabel: LocalizedText;
}[] = [
  {
    title: text("Student information", "শিক্ষার্থীর তথ্য"),
    stepLabel: text("Student", "শিক্ষার্থী"),
  },
  {
    title: text("Class & group", "শ্রেণি ও বিভাগ"),
    stepLabel: text("Class", "শ্রেণি"),
  },
  {
    title: text("Guardian", "অভিভাবক"),
    stepLabel: text("Guardian", "অভিভাবক"),
  },
  {
    title: text("Documents", "কাগজপত্র"),
    stepLabel: text("Documents", "কাগজপত্র"),
  },
];

/** "Blank form": the 4 standard sections, no fields. */
export const blankSections = (): FormSectionDef[] =>
  standardSectionTitles.map((section) => ({
    id: createId("sec"),
    ...section,
    fields: [],
  }));

const photoRules = { maxSizeMB: 2, accept: ["image/jpeg", "image/png"] };
const documentRules = {
  maxSizeMB: 5,
  accept: ["application/pdf", "image/jpeg", "image/png"],
};

/** "Board template": fields used by most Bangladeshi schools. */
export function boardTemplateSections(
  level: FormLevel = "school"
): FormSectionDef[] {
  const [student, classGroup, guardian, documents] = blankSections();
  const classes = levelMeta[level].classes;

  student.fields = [
    field({
      key: "full_name_en",
      type: "text",
      label: text("Full name (English)", "পূর্ণ নাম (ইংরেজি)"),
      required: true,
      validation: { minLength: 3 },
    }),
    field({
      key: "full_name_bn",
      type: "text",
      label: text("Full name (Bangla)", "পূর্ণ নাম (বাংলা)"),
    }),
    field({
      key: "date_of_birth",
      type: "date",
      label: text("Date of birth", "জন্ম তারিখ"),
      required: true,
    }),
    field({
      key: "birth_registration_no",
      type: "number",
      label: text("Birth registration no.", "জন্ম নিবন্ধন নম্বর"),
      required: true,
      help: { en: "17 digits, from the birth certificate" },
      validation: {
        maxLength: 17,
        pattern: "^\\d{17}$",
        patternMessage: "Birth registration numbers have 17 digits",
      },
    }),
    field({
      key: "gender",
      type: "dropdown",
      label: text("Gender", "লিঙ্গ"),
      required: true,
      options: options(
        ["male", "Male", "পুরুষ"],
        ["female", "Female", "নারী"],
        ["other", "Other", "অন্যান্য"]
      ),
    }),
    field({
      key: "student_photo",
      type: "photo",
      label: text("Student photo", "শিক্ষার্থীর ছবি"),
      required: true,
      validation: photoRules,
    }),
  ];

  classGroup.fields = [
    field({
      key: "applying_for_class",
      type: "dropdown",
      label: text("Applying for class", "ভর্তিচ্ছু শ্রেণি"),
      required: true,
      options: classes.map((name) => ({
        id: createId("opt"),
        value: name,
        label: { en: name },
      })),
    }),
    field({
      key: "group",
      type: "dropdown",
      label: text("Group", "বিভাগ"),
      showForClasses: ["Class 9", "Class 10", ...levelMeta.college.classes],
      options: options(
        ["science", "Science", "বিজ্ঞান"],
        ["business", "Business Studies", "ব্যবসায় শিক্ষা"],
        ["humanities", "Humanities", "মানবিক"]
      ),
    }),
    field({
      key: "previous_school",
      type: "text",
      label: text("Previous school", "পূর্ববর্তী বিদ্যালয়"),
    }),
    field({
      key: "previous_gpa",
      type: "number",
      label: text("Previous result (GPA)", "পূর্ববর্তী ফলাফল (জিপিএ)"),
      validation: { min: 0, max: 5 },
    }),
  ];

  guardian.fields = [
    field({
      key: "fathers_name",
      type: "text",
      label: text("Father’s name", "পিতার নাম"),
      required: true,
    }),
    field({
      key: "mothers_name",
      type: "text",
      label: text("Mother’s name", "মাতার নাম"),
      required: true,
    }),
    field({
      key: "guardian_mobile",
      type: "phone",
      label: text("Guardian mobile", "অভিভাবকের মোবাইল"),
      required: true,
    }),
    field({
      key: "guardian_email",
      type: "email",
      label: text("Guardian email", "অভিভাবকের ইমেইল"),
    }),
    field({
      key: "present_address",
      type: "longText",
      label: text("Present address", "বর্তমান ঠিকানা"),
      required: true,
      width: "full",
    }),
  ];

  documents.fields = [
    field({
      key: "birth_certificate",
      type: "file",
      label: text("Birth certificate", "জন্ম সনদ"),
      required: true,
      validation: documentRules,
    }),
    field({
      key: "previous_marksheet",
      type: "file",
      label: text("Previous marksheet", "পূর্ববর্তী নম্বরপত্র"),
      validation: documentRules,
    }),
    field({
      key: "transfer_certificate",
      type: "file",
      label: text("Transfer certificate", "ছাড়পত্র"),
      validation: documentRules,
    }),
  ];

  return [student, classGroup, guardian, documents];
}

/** Keep only the listed answer keys (for shorter variants of the template). */
export const pickFields = (sections: FormSectionDef[], keys: string[]) =>
  sections
    .map((section) => ({
      ...section,
      fields: section.fields.filter((item) => keys.includes(item.key)),
    }))
    .filter((section) => section.fields.length > 0);

export const newField = (type: FieldTypeId): FormFieldDef =>
  field({ key: "", type, label: { en: "" } });
