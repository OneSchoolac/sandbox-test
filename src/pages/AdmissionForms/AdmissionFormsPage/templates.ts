import { createId } from "@/components/FormEngine/utils";
import type {
  FieldTypeId,
  FormFieldDef,
  FormLevel,
  FormSectionDef,
  FormSettings,
  LocalizedText,
} from "@/types/formBuilder";

// Building blocks for admission forms: the 4 standard sections and the
// "Board template" (fields most Bangladeshi schools ask for), Figma 02.02.

// Same lists as LEVEL_CLASSES in the backend's schema/form_definition.py.
// Pre-primary classes are offered by every school level; an institute opens a
// form only for the classes it picks.
const range = (prefix: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix} ${from + i}`);
const prePrimary = ["Play", "Nursery", "KG"];
const hsc = ["HSC 1st year", "HSC 2nd year"];
const dakhilUpper = ["Dakhil 9", "Dakhil 10"];
const alim = ["Alim 1st year", "Alim 2nd year"];
const oLevel = ["O Level (Grade 9)", "O Level (Grade 10)"];
const aLevel = ["AS Level", "A2 Level"];

export const levelMeta: Record<
  FormLevel,
  { label: string; classes: string[] }
> = {
  primary: {
    label: "Primary (Play–Class 5)",
    classes: [...prePrimary, ...range("Class", 1, 5)],
  },
  school: {
    label: "School (Play–Class 10)",
    classes: [...prePrimary, ...range("Class", 1, 10)],
  },
  college: {
    label: "College (HSC)",
    classes: hsc,
  },
  "school-college": {
    label: "School & College (Play–Class 12)",
    classes: [...prePrimary, ...range("Class", 1, 10), ...hsc],
  },
  madrasah: {
    label: "Madrasah (Shishu–Alim)",
    classes: [
      "Shishu",
      ...range("Ebtedayi", 1, 5),
      ...range("Dakhil", 6, 10),
      ...alim,
    ],
  },
  "english-medium": {
    label: "English medium (Playgroup–A Level)",
    classes: [
      "Playgroup",
      "Nursery",
      "KG",
      ...range("Grade", 1, 8),
      ...oLevel,
      ...aLevel,
    ],
  },
};

/** Default form settings for a level (pilot D7): English-medium forms open in
 * English, everything else in Bangla. */
export const levelSettings = (level: FormLevel): FormSettings => ({
  layout: "steps",
  columns: 2,
  languages: level === "english-medium" ? ["en", "bn"] : ["bn", "en"],
});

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
  { id: "hsc", label: "HSC", classes: hsc },
  { id: "pre-primary", label: "Play–KG", classes: prePrimary },
  {
    id: "dakhil-alim",
    label: "Dakhil 9–10 & Alim",
    classes: [...dakhilUpper, ...alim],
  },
  { id: "o-a-level", label: "O & A Level", classes: [...oLevel, ...aLevel] },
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

/** Optional "Version & shift" fields (pilot D15), off unless asked for. */
export const versionShiftFields = (): FormFieldDef[] => [
  field({
    key: "version",
    type: "radio",
    label: text("Version", "ভার্সন"),
    required: true,
    options: options(
      ["Bangla", "Bangla version", "বাংলা ভার্সন"],
      ["English", "English version", "ইংলিশ ভার্সন"]
    ),
  }),
  field({
    key: "shift",
    type: "radio",
    label: text("Shift", "শিফট"),
    required: true,
    options: options(["Morning", "Morning", "প্রভাতি"], ["Day", "Day", "দিবা"]),
  }),
];

const birthRegistration = (required: boolean): FieldSeed => ({
  key: "birth_registration_no",
  type: "number",
  label: text("Birth registration no.", "জন্ম নিবন্ধন নম্বর"),
  required,
  help: { en: "17 digits, from the birth certificate" },
  validation: {
    maxLength: 17,
    pattern: "^\\d{17}$",
    patternMessage: "Birth registration numbers have 17 digits",
  },
});

/** Group choices and the classes that ask for them, per level. */
const groupFor = (level: FormLevel): FieldSeed | null => {
  if (level === "english-medium") return null;
  if (level === "madrasah")
    return {
      key: "group",
      type: "dropdown",
      label: text("Group", "বিভাগ"),
      required: true,
      showForClasses: [...dakhilUpper, ...alim],
      options: options(
        ["science", "Science", "বিজ্ঞান"],
        ["general", "General", "সাধারণ"],
        ["mujabbid", "Mujabbid", "মুজাব্বিদ"]
      ),
    };
  return {
    key: "group",
    type: "dropdown",
    label: text("Group", "বিভাগ"),
    showForClasses: ["Class 9", "Class 10", ...hsc],
    options: options(
      ["science", "Science", "বিজ্ঞান"],
      ["business", "Business Studies", "ব্যবসায় শিক্ষা"],
      ["humanities", "Humanities", "মানবিক"]
    ),
  };
};

/** Identity: birth registration, or (English medium) a passport instead. */
const identityFields = (level: FormLevel): FormFieldDef[] => {
  if (level !== "english-medium") return [field(birthRegistration(true))];
  return [
    field({
      key: "id_type",
      type: "radio",
      label: text("Identity document", "পরিচয়পত্র"),
      required: true,
      defaultValue: "birth_registration",
      options: options(
        ["birth_registration", "Birth registration", "জন্ম নিবন্ধন"],
        ["passport", "Passport", "পাসপোর্ট"]
      ),
    }),
    field({
      ...birthRegistration(true),
      showWhen: {
        fieldKey: "id_type",
        operator: "equals",
        value: "birth_registration",
      },
    }),
    field({
      key: "passport_no",
      type: "text",
      label: text("Passport no.", "পাসপোর্ট নম্বর"),
      required: true,
      validation: { minLength: 6, maxLength: 20 },
      showWhen: { fieldKey: "id_type", operator: "equals", value: "passport" },
    }),
  ];
};

/** Previous institution and result, per level. */
const previousFields = (level: FormLevel): FormFieldDef[] => {
  if (level === "english-medium")
    return [
      field({
        key: "previous_school",
        type: "text",
        label: text("Previous school", "পূর্ববর্তী বিদ্যালয়"),
      }),
      field({
        key: "previous_result",
        type: "text",
        label: text("Previous result", "পূর্ববর্তী ফলাফল"),
        placeholder: { en: "e.g. Grade 6, 85% or O Level: 5A* 3A" },
      }),
      field({
        key: "exam_board",
        type: "dropdown",
        label: text("Exam board", "পরীক্ষা বোর্ড"),
        showForClasses: [...oLevel, ...aLevel],
        options: options(
          ["Edexcel", "Edexcel (Pearson)"],
          ["Cambridge", "Cambridge"],
          ["Other", "Other", "অন্যান্য"]
        ),
      }),
    ];
  const madrasah = level === "madrasah";
  return [
    field({
      key: "previous_school",
      type: "text",
      label: madrasah
        ? text("Previous institution", "পূর্ববর্তী প্রতিষ্ঠান")
        : text("Previous school", "পূর্ববর্তী বিদ্যালয়"),
    }),
    ...(madrasah
      ? [
          field({
            key: "previous_board",
            type: "dropdown",
            label: text(
              "Previous institution type",
              "পূর্ববর্তী প্রতিষ্ঠানের ধরন"
            ),
            help: {
              en: "Applicants often move between madrasah and general schools",
            },
            options: options(
              ["Madrasah", "Madrasah (Aliya)", "মাদ্রাসা (আলিয়া)"],
              ["General", "General school", "সাধারণ বিদ্যালয়"],
              ["Other", "Other", "অন্যান্য"]
            ),
          }),
        ]
      : []),
    field({
      key: "previous_gpa",
      type: "number",
      label: text("Previous result (GPA)", "পূর্ববর্তী ফলাফল (জিপিএ)"),
      validation: { min: 0, max: 5 },
    }),
  ];
};

/** "Board template": fields used by most Bangladeshi institutes of a level.
 * `versionShift` adds the optional Version and Shift questions. */
export function boardTemplateSections(
  level: FormLevel = "school",
  { versionShift = false }: { versionShift?: boolean } = {}
): FormSectionDef[] {
  const [student, classGroup, guardian, documents] = blankSections();
  const classes = levelMeta[level].classes;
  const group = groupFor(level);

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
    ...identityFields(level),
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
    ...(group ? [field(group)] : []),
    ...(versionShift ? versionShiftFields() : []),
    ...previousFields(level),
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
      help: { en: "Admission updates come to this number by SMS" },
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

  // Pilot D3: only the photo is required by default; the institute can mark
  // any document required in the builder.
  documents.fields = [
    field({
      key: "birth_certificate",
      type: "file",
      label: text("Birth certificate", "জন্ম সনদ"),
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
