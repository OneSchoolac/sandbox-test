import {
  useClassLevels,
  useDepartments,
  useSections,
  useTeachers,
} from "@/api/hooks/useSchool";
import type {
  ApiAcademicYear,
  ApiDepartment,
  ApiInstituteSubject,
  ApiSection,
  ApiStudent,
  ApiTeacher,
  SubjectGroup,
  SubjectLevel,
} from "@/api/services/schoolService";
import { useAuth } from "@/hooks/useAuth";
import { isHiddenSection } from "@/utils/sections";
import { useMemo } from "react";
import { useSession } from "@/hooks/useSession";

// API-backed academic structure for the Academic pages (backend ARD 0004 §2,
// §4). Heads of department and class teachers are teacher profile ids. The API keeps sections per academic year; the UI shows
// the current year's sections as part of each class.

export type ClassRow = {
  /** Class level id. */
  id: string;
  code: string;
  name: string;
  departmentId: string | null;
  seatsPerSection: number | null;
  sortOrder: number;
  /** False: taught as one group; its one section is never named in the UI. */
  usesSections: boolean;
  /** This year's sections, A → Z. */
  sections: ApiSection[];
};

/** Several queries seen as one, for <QueryState>. */
export function combineQueries(
  queries: {
    isPending: boolean;
    isError: boolean;
    error: unknown;
    isFetching: boolean;
    refetch: () => unknown;
  }[]
) {
  const failed = queries.find((query) => query.isError);
  return {
    isPending: queries.some((query) => query.isPending),
    isError: !!failed,
    error: failed?.error,
    isFetching: queries.some((query) => query.isFetching),
    refetch: () => queries.forEach((query) => query.refetch()),
  };
}

export type ClassStructure = {
  year: ApiAcademicYear | undefined;
  departments: ApiDepartment[];
  classes: ClassRow[];
  /** Active teacher profiles (pickers for heads and class teachers). */
  teachers: ApiTeacher[];
  /** Any teacher's name by profile id, including former ones. */
  teacherName: (teacherProfileId: string | null | undefined) => string | undefined;
  /** Every query the structure depends on. */
  query: ReturnType<typeof combineQueries>;
  /** False until the years list loads; then whether a current year exists. */
  hasYear: boolean;
};

/** `yearId` shows another year's sections; default is the session picked in the top bar. */
export function useClassStructure(yearId?: string): ClassStructure {
  const { query: yearsQuery, year: session } = useSession();
  const year = yearsQuery.data?.items.find((item) => item.id === yearId) ?? session;
  const departmentsQuery = useDepartments();
  const levelsQuery = useClassLevels();
  const sectionsQuery = useSections(year?.id, !!year);
  // Every status, so a head who left still shows by name (≤ 100 teachers).
  // Teachers can't list teachers; names then come from per-section reads.
  const canReadTeachers = useAuth().can("teachers:read");
  const teachersQuery = useTeachers({ page_size: 100 }, canReadTeachers);

  const classes = useMemo<ClassRow[]>(() => {
    const sections = sectionsQuery.data?.items ?? [];
    return (levelsQuery.data?.items ?? []).map((level) => ({
      id: level.id,
      code: level.code,
      name: level.name,
      departmentId: level.department_id,
      seatsPerSection: level.seats_per_section,
      sortOrder: level.sort_order,
      usesSections: level.uses_sections ?? true,
      sections: sections
        .filter((section) => section.class_level_id === level.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }));
  }, [levelsQuery.data, sectionsQuery.data]);

  const teachers = useMemo(
    () => (teachersQuery.data?.items ?? []).filter((teacher) => teacher.employment_status === "active"),
    [teachersQuery.data]
  );

  const names = useMemo(
    () => new Map((teachersQuery.data?.items ?? []).map((teacher) => [teacher.id, teacher.name])),
    [teachersQuery.data]
  );

  return {
    year,
    departments: departmentsQuery.data?.items ?? [],
    classes,
    teachers,
    teacherName: (id) => (id ? names.get(id) : undefined),
    // Sections only load once a current year exists.
    query: combineQueries([
      yearsQuery,
      departmentsQuery,
      levelsQuery,
      ...(year ? [sectionsQuery] : []),
      ...(canReadTeachers ? [teachersQuery] : []),
    ]),
    hasYear: !!year,
  };
}

// ---------------------------------------------------------------- labels

export const subjectLevelLabels: Record<SubjectLevel, string> = {
  pre_primary: "Pre-primary",
  primary: "Primary",
  secondary: "Secondary",
  higher_secondary: "Higher Secondary",
};

export const subjectGroupLabels: Record<SubjectGroup, string> = {
  common: "Common",
  science: "Science",
  business: "Business",
  humanities: "Humanities",
  general: "General",
  mujabbid: "Mujabbid",
};

/** "Nafisa" + "Anjum" → "Nafisa Anjum". */
export const fullName = (student: Pick<ApiStudent, "given_name" | "middle_name" | "family_name">) =>
  [student.given_name, student.middle_name, student.family_name].filter(Boolean).join(" ");

/** A short unique code from a name, for department and class codes. */
export function codeFrom(name: string, taken: string[]) {
  const base =
    name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24) || "ITEM";
  let code = base;
  for (let n = 2; taken.includes(code); n++) code = `${base}-${n}`;
  return code;
}

/**
 * "Class 9 · Science" + section "B" → "Class 9 B · Science"; a class without
 * sections keeps its own name.
 */
export function sectionTitle(className: string, section: string, usesSections?: boolean) {
  if (isHiddenSection(section, usesSections)) return className;
  const [base, ...rest] = className.split(" · ");
  return [`${base} ${section}`, ...rest].join(" · ");
}

/** "+8801712234518" / "01712234518" → "017••••4518". */
export function maskPhone(phone: string | null | undefined) {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "").replace(/^880/, "0");
  return digits.length >= 8 ? `${digits.slice(0, 3)}••••${digits.slice(-4)}` : phone;
}

/** Institute label, else the directory default ("33 of 100" → "33%" when out of 100). */
export function passMarkOf(
  subject: Pick<ApiInstituteSubject, "pass_mark_label" | "pass_mark" | "full_marks">
) {
  if (subject.pass_mark_label) return subject.pass_mark_label;
  if (subject.pass_mark === null) return "—";
  if (subject.full_marks === 100 || subject.full_marks === null) return `${subject.pass_mark}%`;
  return `${subject.pass_mark} of ${subject.full_marks}`;
}

/** "Arif Islam" → given "Arif", family "Islam"; one word stays a given name. */
export function splitName(full: string) {
  const words = full.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return { given: words[0] ?? "", family: null };
  return { given: words.slice(0, -1).join(" "), family: words.at(-1) ?? null };
}

/** "1712-234518" → "01712234518" (the API's local format). */
export const localPhone = (mobile: string) => `0${mobile.replace(/\D/g, "")}`;
