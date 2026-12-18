import type {
  MarkEntryStatus,
  MarkParts,
  ResultScheme,
  Tabulation,
  TabulationRow,
} from "@/api/services/assessmentsService";
import type {
  DocumentLocale,
  PublishedMarksheet,
} from "@/api/services/resultsService";

export type { DocumentLocale };

export type MarksheetSubject = {
  code: string;
  name: string;
  /** Bangla name, when the school has one (documents in bn / both). */
  nameBn?: string | null;
  fullMarks: number;
  obtained: number | null;
  /** Only for a single paper with parts (written / MCQ / practical). */
  parts: MarkParts | null;
  status: MarkEntryStatus;
  passed: boolean | null;
  grade: string | null;
  gradeBn?: string | null;
  gradePoint: number | null;
  inGpa: boolean;
  isFourth: boolean;
  grace?: number;
  components?: Record<string, number>;
  /** Descriptive (pre-primary) classes: a rating instead of marks. */
  rating?: string | null;
  ratingBn?: string | null;
};

/** What the shared marksheet shows; each source (tabulation, public check, portal) maps into it. */
export type MarksheetData = {
  school?: string;
  exam: string;
  student: {
    name: string;
    nameBn?: string | null;
    admissionNumber: string | null;
    className: string;
    classNameBn?: string | null;
    sectionName: string;
    rollNumber: number | null;
  };
  scheme: ResultScheme;
  outcome: "pass" | "fail" | "pending";
  gpa: number | null;
  gpaWithoutFourth: number | null;
  grade: string | null;
  gradeBn?: string | null;
  totalObtained: number;
  totalFull: number;
  percent: number | null;
  subjects: MarksheetSubject[];
  /** Left out when the school hides positions from families. */
  positions?: { section: number | null; class: number | null };
  correctedAt?: string | null;
  /** The school's document language, when the source says (published sheets). */
  documentLocale?: DocumentLocale;
};

/** "Annual Examination 2026", not "Annual Examination 2026 · 2026". */
export const examLabel = (name: string, year: string | null | undefined) =>
  year && !name.includes(year) ? `${name} · ${year}` : name;

export const formatMark = (value: number | string | null | undefined) => {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  return Number.isInteger(n)
    ? String(n)
    : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
};

const hasParts = (parts: MarkParts | null | undefined) =>
  !!parts && (parts.mcq !== null || parts.practical !== null);

/** A tabulation row (admin marks sheet) as a marksheet. */
export function marksheetFromTabulation(
  row: TabulationRow,
  sheet: Tabulation,
  context: { exam: string; className: string; school?: string }
): MarksheetData {
  return {
    school: context.school,
    exam: context.exam,
    student: {
      name: row.name,
      admissionNumber: row.admission_number,
      className: context.className,
      sectionName: row.class_section_name,
      rollNumber: row.roll_number,
    },
    scheme: sheet.result_scheme,
    outcome: row.outcome,
    gpa: row.result.gpa === null ? null : Number(row.result.gpa),
    gpaWithoutFourth:
      row.result.gpa_without_fourth === null
        ? null
        : Number(row.result.gpa_without_fourth),
    grade: row.result.grade,
    totalObtained: Number(row.total_obtained),
    totalFull: Number(row.total_full),
    percent: row.percent,
    positions: { section: row.section_position, class: row.class_position },
    subjects: row.result.subjects.map((subject) => {
      const cell =
        subject.papers === 1 ? row.marks[subject.subject_ids[0]] : undefined;
      return {
        code: subject.code,
        name: subject.name,
        fullMarks: Number(subject.full_marks),
        obtained:
          subject.marks_obtained === null
            ? null
            : Number(subject.marks_obtained),
        parts: hasParts(cell?.parts) ? cell!.parts : null,
        status: subject.entry_status,
        passed: subject.passed,
        grade: subject.grade,
        gradePoint:
          subject.grade_point === null ? null : Number(subject.grade_point),
        inGpa: subject.in_gpa,
        isFourth: subject.is_fourth,
      };
    }),
  };
}

const num = (value: number | string | null | undefined) =>
  value === null || value === undefined ? null : Number(value);

/** A published marksheet (public check, portal, admin profile) as a marksheet. */
export function marksheetFromPublished(
  sheet: PublishedMarksheet,
  options: { school?: string } = {}
): MarksheetData {
  if (sheet.kind === "final" && sheet.final_subjects) {
    const result = sheet.result;
    const total = Number(sheet.summary.total_obtained);
    const full = Number(sheet.summary.total_full);
    return {
      school: options.school,
      exam: examLabel(sheet.exam.name, sheet.exam.academic_year_name),
      student: {
        name: sheet.student.name,
        nameBn: sheet.student.name_bn,
        admissionNumber: sheet.student.admission_number,
        className: sheet.student.class_level_name ?? "",
        classNameBn: sheet.student.class_level_name_bn,
        sectionName: sheet.student.class_section_name ?? "",
        rollNumber: sheet.student.roll_number,
      },
      scheme: result?.scheme ?? "gpa",
      outcome: result?.outcome ?? "pending",
      gpa: num(result?.gpa),
      gpaWithoutFourth: null,
      grade: result?.division?.name_en ?? null,
      gradeBn: result?.division?.name_bn ?? null,
      totalObtained: total,
      totalFull: full,
      percent: full ? Math.round((total * 10000) / full) / 100 : null,
      subjects: sheet.final_subjects.map((subject) => ({
        code: subject.code,
        name: subject.name,
        fullMarks: subject.full_marks,
        obtained: subject.final_mark,
        parts: null,
        status: subject.status,
        passed: subject.passed,
        grade: subject.grade,
        gradePoint: subject.grade_point,
        inGpa: subject.in_gpa,
        isFourth: subject.is_fourth,
        grace: subject.grace,
        components: subject.components,
      })),
      positions: sheet.positions ?? undefined,
      documentLocale: sheet.document_locale,
    };
  }
  const papers = new Map(
    sheet.subjects.map((paper) => [paper.subject_code, paper])
  );
  const rated = sheet.subjects.filter((paper) => paper.rating);
  const subjects: MarksheetSubject[] =
    sheet.result && rated.length === 0
      ? sheet.result.subjects.map((subject) => {
          const paper =
            subject.papers === 1 ? papers.get(subject.code) : undefined;
          return {
            code: subject.code,
            name: subject.name,
            nameBn: papers.get(subject.code)?.subject_name_bn ?? null,
            fullMarks: Number(subject.full_marks),
            obtained: num(subject.marks_obtained),
            parts: hasParts(paper?.parts) ? paper!.parts : null,
            status: subject.entry_status,
            passed: subject.passed,
            grade: subject.grade,
            gradePoint: num(subject.grade_point),
            inGpa: subject.in_gpa,
            isFourth: subject.is_fourth,
          };
        })
      : sheet.subjects.map((paper) => ({
          code: paper.subject_code,
          name: paper.subject_name,
          nameBn: paper.subject_name_bn ?? null,
          fullMarks: Number(paper.full_marks ?? 0),
          obtained: num(paper.marks_obtained),
          parts: hasParts(paper.parts) ? paper.parts : null,
          status: paper.entry_status,
          passed: paper.outcome === "rated" ? null : paper.outcome === "pass",
          grade: paper.grade,
          gradePoint: num(paper.grade_point),
          inGpa: paper.in_gpa ?? true,
          isFourth: paper.is_fourth ?? false,
          rating: paper.rating ? (paper.rating_label ?? null) : null,
          ratingBn: paper.rating ? (paper.rating_label_bn ?? null) : null,
        }));
  const total = Number(sheet.summary.total_obtained);
  const full = Number(sheet.summary.total_full);
  const failed = sheet.summary.failed + sheet.summary.absent;
  return {
    school: options.school,
    exam: examLabel(sheet.exam.name, sheet.exam.academic_year_name),
    student: {
      name: sheet.student.name,
      nameBn: sheet.student.name_bn ?? null,
      admissionNumber: sheet.student.admission_number,
      className: sheet.student.class_level_name ?? "",
      classNameBn: sheet.student.class_level_name_bn ?? null,
      sectionName: sheet.student.class_section_name ?? "",
      rollNumber: sheet.student.roll_number,
    },
    scheme: rated.length ? "descriptive" : (sheet.result?.scheme ?? "gpa"),
    outcome: sheet.result?.outcome ?? (failed ? "fail" : "pass"),
    gpa: num(sheet.result?.gpa),
    gpaWithoutFourth: num(sheet.result?.gpa_without_fourth),
    grade: sheet.result?.grade ?? null,
    totalObtained: total,
    totalFull: full,
    percent: full ? Math.round((total * 10000) / full) / 100 : null,
    subjects,
    positions: sheet.positions ?? undefined,
    correctedAt: sheet.corrected_at,
    documentLocale: sheet.document_locale,
  };
}

export type MarksheetLabels = {
  student: string;
  studentId: string;
  className: string;
  roll: string;
  subject: string;
  full: string;
  parts: string;
  obtained: string;
  grade: string;
  point: string;
  total: string;
  gpa: string;
  sectionPosition: string;
  classPosition: string;
  withoutFourth: string;
  fourth: string;
  notInGpa: string;
  absent: string;
  exempt: string;
  corrected: string;
  result: string;
  failedIn: string;
  outcome: Record<"pass" | "fail" | "pending", string>;
  signatures: string[];
};

export const marksheetLabels: Record<"en" | "bn", MarksheetLabels> = {
  en: {
    student: "Student",
    studentId: "Student ID",
    className: "Class",
    roll: "Roll",
    subject: "Subject",
    full: "Full",
    parts: "Written · MCQ · Practical",
    obtained: "Obtained",
    grade: "Grade",
    point: "Point",
    total: "Total",
    gpa: "GPA",
    sectionPosition: "Section position",
    classPosition: "Class position",
    withoutFourth: "GPA without the 4th subject",
    fourth: "4th subject",
    notInGpa: "not in GPA",
    absent: "Absent",
    exempt: "Exempt",
    corrected: "Corrected",
    result: "Result",
    failedIn: "Failed in",
    outcome: { pass: "Passed", fail: "Failed", pending: "Incomplete" },
    signatures: ["Class teacher", "Head teacher", "Guardian"],
  },
  bn: {
    student: "শিক্ষার্থী",
    studentId: "শিক্ষার্থী আইডি",
    className: "শ্রেণি",
    roll: "রোল",
    subject: "বিষয়",
    full: "পূর্ণমান",
    parts: "লিখিত · এমসিকিউ · ব্যবহারিক",
    obtained: "প্রাপ্ত নম্বর",
    grade: "গ্রেড",
    point: "পয়েন্ট",
    total: "মোট",
    gpa: "জিপিএ",
    sectionPosition: "শাখায় অবস্থান",
    classPosition: "শ্রেণিতে অবস্থান",
    withoutFourth: "৪র্থ বিষয় ছাড়া জিপিএ",
    fourth: "৪র্থ বিষয়",
    notInGpa: "জিপিএতে নেই",
    absent: "অনুপস্থিত",
    exempt: "অব্যাহতি",
    corrected: "সংশোধিত",
    result: "ফলাফল",
    failedIn: "অকৃতকার্য বিষয়",
    outcome: { pass: "উত্তীর্ণ", fail: "অনুত্তীর্ণ", pending: "অসম্পূর্ণ" },
    signatures: ["শ্রেণি শিক্ষক", "প্রধান শিক্ষক", "অভিভাবক"],
  },
};
