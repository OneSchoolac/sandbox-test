import type { Subject, SubjectCurriculum, SubjectGroup, SubjectLevel, SubjectType } from "./type";

// Mock data from Figma "03 · Subjects Directory" (nodes 34:9133 – 35:11784).
// The list lives in ./store.ts so add / edit / remove / import persist in a session.

export const levelLabels: Record<SubjectLevel, string> = {
  "pre-primary": "Pre-primary",
  primary: "Primary",
  secondary: "Secondary",
  "higher-secondary": "Higher Secondary",
};

export const levelBreakdownLabels: Record<SubjectLevel, string> = {
  "pre-primary": "Pre-primary (Play – KG)",
  primary: "Primary (Class 1–5)",
  secondary: "Secondary (Class 6–10)",
  "higher-secondary": "Higher Secondary (HSC)",
};

export const groupLabels: Record<SubjectGroup, string> = {
  common: "Common",
  science: "Science",
  business: "Business",
  humanities: "Humanities",
  general: "General (madrasah)",
  mujabbid: "Mujabbid (madrasah)",
};

export const curriculumLabels: Record<SubjectCurriculum, string> = {
  nctb: "NCTB (general)",
  madrasah: "Madrasah",
  english_medium: "English medium",
};

export const typeLabels: Record<SubjectType, string> = {
  compulsory: "Compulsory",
  group: "Group",
  fourth: "4th subject",
  optional: "Optional",
};

/** Practical part choices in the add / edit modal. */
export const practicalOptions = [
  { value: "0", label: "No practical" },
  { value: "25", label: "25 marks practical" },
  { value: "50", label: "50 marks practical" },
];

type Seed = [
  code: string,
  name: string,
  nameBn: string,
  level: SubjectLevel,
  group: SubjectGroup,
  type: SubjectType,
  usedBy: number,
  practicalMarks?: number,
];

const seeds: Seed[] = [
  [
    "101",
    "Bangla 1st Paper",
    "বাংলা ১ম পত্র",
    "secondary",
    "common",
    "compulsory",
    118,
  ],
  [
    "107",
    "English 1st Paper",
    "ইংরেজি ১ম পত্র",
    "secondary",
    "common",
    "compulsory",
    118,
  ],
  ["109", "Mathematics", "গণিত", "secondary", "common", "compulsory", 121],
  [
    "154",
    "Information & Communication Technology",
    "তথ্য ও যোগাযোগ প্রযুক্তি",
    "secondary",
    "common",
    "compulsory",
    119,
    25,
  ],
  ["136", "Physics", "পদার্থবিজ্ঞান", "secondary", "science", "group", 104, 25],
  ["137", "Chemistry", "রসায়ন", "secondary", "science", "group", 104, 25],
  [
    "126",
    "Higher Mathematics",
    "উচ্চতর গণিত",
    "secondary",
    "science",
    "fourth",
    88,
    25,
  ],
  [
    "143",
    "Business Entrepreneurship",
    "ব্যবসায় উদ্যোগ",
    "secondary",
    "business",
    "group",
    72,
  ],
  [
    "153",
    "Bangladesh & World Civilization",
    "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা",
    "secondary",
    "humanities",
    "group",
    61,
  ],
  [
    "P05",
    "Elementary Science",
    "প্রাথমিক বিজ্ঞান",
    "primary",
    "common",
    "compulsory",
    74,
  ],
  [
    "174",
    "Physics 1st Paper",
    "পদার্থবিজ্ঞান ১ম পত্র",
    "higher-secondary",
    "science",
    "group",
    41,
    25,
  ],
  [
    "134",
    "Agriculture Studies",
    "কৃষিশিক্ষা",
    "secondary",
    "common",
    "fourth",
    0,
    25,
  ],
  [
    "P11",
    "Arts & Crafts",
    "চারু ও কারুকলা",
    "primary",
    "common",
    "optional",
    0,
  ],
];

/**
 * Demo catalogue. Not used by the page (it reads the API); kept as the source for
 * a development seed (docs/db-design/06 §Backfill).
 */
export const initialSubjects: Subject[] = seeds.map(
  ([code, name, nameBn, level, group, type, usedBy, practicalMarks = 0]) => ({
    code,
    name,
    nameBn,
    level,
    group,
    type,
    curriculum: "nctb",
    fullMarks: 100,
    passMark: 33,
    practicalMarks,
    usedBy,
  })
);

/** Active institutes; the "Used by" bar is relative to this. */
export const ACTIVE_INSTITUTES = 136;
