import type {
  AdmissionFormDefinition,
  FormSectionDef,
  FormSettings,
} from "@/types/formBuilder";
import { boardTemplateSections, pickFields } from "./templates";

// Mock forms for Figma "02 · Admission Forms" (node 30:6521). Replace with the
// Owner forms API; FormEngine/legacyAdapter.ts maps to the current contract.

export const defaultSettings: FormSettings = {
  layout: "steps",
  columns: 2,
  languages: ["en", "bn"],
};

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

/** Snapshot as of the last publish, before 2 additions and 1 edit (Figma 02.04). */
function publishedBefore(sections: FormSectionDef[]): FormSectionDef[] {
  const copy: FormSectionDef[] = structuredClone(sections);
  for (const section of copy) {
    section.fields = section.fields
      .filter(
        (field) =>
          !["guardian_email", "transfer_certificate"].includes(field.key)
      )
      .map((field) =>
        field.key === "previous_school" ? { ...field, required: true } : field
      );
  }
  return copy;
}

const standardV2 = boardTemplateSections("school");
const college = boardTemplateSections("college");
const primary = pickFields(boardTemplateSections("primary"), [
  "full_name_en",
  "full_name_bn",
  "date_of_birth",
  "birth_registration_no",
  "gender",
  "student_photo",
  "applying_for_class",
  "fathers_name",
  "mothers_name",
  "guardian_mobile",
  "present_address",
  "birth_certificate",
]);
const transfer = pickFields(boardTemplateSections("school"), [
  "full_name_en",
  "date_of_birth",
  "student_photo",
  "applying_for_class",
  "previous_school",
  "guardian_mobile",
  "transfer_certificate",
  "previous_marksheet",
]);
const sonargaon = boardTemplateSections("school-college");
const scholarship = pickFields(boardTemplateSections("school"), [
  "full_name_en",
  "applying_for_class",
  "previous_gpa",
  "guardian_mobile",
  "previous_marksheet",
]);

/**
 * Demo forms. Not used by the page (it reads the API); kept as the source for a
 * development seed (docs/db-design/06 §Backfill).
 */
export const initialForms: AdmissionFormDefinition[] = [
  {
    id: "school-standard-v2",
    name: "School Admission — Standard v2",
    level: "school",
    status: "published",
    kind: "standard",
    version: 2,
    sections: standardV2,
    publishedSections: publishedBefore(standardV2),
    settings: defaultSettings,
    assignedInstituteIds: [
      "padma-ideal",
      "meghna-valley",
      "buriganga-ideal",
      "surma-girls",
    ],
    applicationsThisSession: 186,
    updatedAt: daysAgo(2),
  },
  {
    id: "college-hsc",
    name: "College (HSC) Admission",
    level: "college",
    status: "published",
    kind: "standard",
    version: 1,
    sections: college,
    publishedSections: structuredClone(college),
    settings: defaultSettings,
    assignedInstituteIds: ["jamuna-residential"],
    applicationsThisSession: 74,
    updatedAt: daysAgo(12),
  },
  {
    id: "primary",
    name: "Primary Admission · Class 1–5",
    level: "primary",
    status: "published",
    kind: "standard",
    version: 1,
    sections: primary,
    publishedSections: structuredClone(primary),
    settings: defaultSettings,
    assignedInstituteIds: ["karnaphuli-public", "teesta-model"],
    applicationsThisSession: 41,
    updatedAt: daysAgo(30),
  },
  {
    id: "mid-year-transfer",
    name: "Mid-year Transfer · Short form",
    level: "school",
    status: "published",
    kind: "standard",
    version: 1,
    sections: transfer,
    publishedSections: structuredClone(transfer),
    settings: { ...defaultSettings, layout: "single-page" },
    assignedInstituteIds: [],
    applicationsThisSession: 9,
    updatedAt: daysAgo(45),
  },
  {
    id: "sonargaon-custom",
    name: "Sonargaon Model Academy · Custom",
    level: "school-college",
    status: "published",
    kind: "custom",
    ownerInstituteId: "sonargaon-model",
    version: 3,
    sections: sonargaon,
    publishedSections: structuredClone(sonargaon),
    settings: defaultSettings,
    assignedInstituteIds: ["sonargaon-model"],
    applicationsThisSession: 52,
    updatedAt: daysAgo(6),
  },
  {
    id: "scholarship",
    name: "Scholarship Application",
    level: "school",
    status: "draft",
    kind: "standard",
    version: 0,
    sections: scholarship,
    settings: { ...defaultSettings, layout: "single-page", columns: 1 },
    assignedInstituteIds: [],
    applicationsThisSession: 0,
    updatedAt: daysAgo(1),
  },
];
