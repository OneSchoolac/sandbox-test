import type { Tone } from "@/lib/tones";
import type { DepartmentLevel, SubjectType, TeacherStatus } from "@/api/services/schoolService";
import { differenceInMonths, format, parseISO } from "date-fns";

export type Level = DepartmentLevel;

/** Designations offered in Add teacher (the API stores free text). */
export type Designation =
  | "Head Teacher"
  | "Senior Teacher"
  | "Assistant Teacher"
  | "Lecturer";

export const levelLabels: Record<Level, string> = {
  primary: "Primary",
  secondary: "Secondary",
  higher: "Higher Secondary",
};

/** Department level choices (A04.01). */
export const levelOptions: { value: Level; label: string }[] = [
  { value: "primary", label: "Primary (Class 1–5)" },
  { value: "secondary", label: "Secondary (Class 6–10)" },
  { value: "higher", label: "Higher Secondary (HSC)" },
];

export const groupOptions = [
  { value: "Science", label: "Science" },
  { value: "Business", label: "Business Studies" },
  { value: "Humanities", label: "Humanities" },
  { value: "Vocational", label: "Vocational" },
];

export const subjectTypeMeta: Record<SubjectType, { label: string; tone: Tone }> = {
  compulsory: { label: "Compulsory", tone: "neutral" },
  group: { label: "Group", tone: "brand" },
  fourth: { label: "4th subject", tone: "purple" },
  optional: { label: "Optional", tone: "teal" },
};

export const teacherStatusMeta: Record<TeacherStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  leave: { label: "On leave", tone: "warning" },
  former: { label: "Former", tone: "neutral" },
};

export const designations: Designation[] = [
  "Head Teacher",
  "Senior Teacher",
  "Assistant Teacher",
  "Lecturer",
];

export const designationTone: Record<Designation, Tone> = {
  "Head Teacher": "teal",
  "Senior Teacher": "brand",
  "Assistant Teacher": "neutral",
  Lecturer: "purple",
};

export const formatDate = (iso: string, pattern = "d MMM yyyy") =>
  iso ? format(parseISO(iso), pattern) : "—";

/** "12 years 10 months" since an ISO date. */
export function tenure(iso: string) {
  const months = Math.max(0, differenceInMonths(new Date(), parseISO(iso)));
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (rest || !years) parts.push(`${rest} month${rest === 1 ? "" : "s"}`);
  return parts.join(" ");
}

/** Bar/text tone for an entry percentage. */
export const entryTone = (entry: number): Tone =>
  entry >= 100 ? "success" : entry >= 50 ? "brand" : "warning";
