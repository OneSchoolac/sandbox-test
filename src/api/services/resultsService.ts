import { apiClient } from "../clients/apiClient";
import type {
  CombinedSubject,
  MarkEntryStatus,
  MarkParts,
  MessageChannel,
  ResultScheme,
  Tabulation,
} from "./assessmentsService";
import { call } from "./identityService";

// Results for families, class teachers and the public check (PRD 08, 2026-12-13).

export type Positions = { section: number | null; class: number | null };

/** One paper of a published marksheet (backend `result_check.marksheet`). */
export type MarksheetPaper = {
  subject_code: string;
  subject_name: string;
  subject_name_bn?: string | null;
  full_marks: number | string | null;
  pass_mark: number | string | null;
  marks_obtained: number | string | null;
  parts: MarkParts | null;
  entry_status: MarkEntryStatus;
  outcome: "pass" | "fail" | "absent" | "pending" | "rated";
  grade: string | null;
  grade_point: number | string | null;
  rating?: string;
  rating_label?: string;
  rating_label_bn?: string;
  is_fourth?: boolean;
  in_gpa?: boolean;
};

export type DocumentLocale = "en" | "bn" | "both";

export type PublishedMarksheet = {
  kind?: "final";
  exam: {
    id: string;
    name: string;
    exam_type: string | null;
    academic_year_name: string | null;
    published_at: string | null;
  };
  student: {
    id: string;
    name: string;
    name_bn?: string | null;
    admission_number: string | null;
    class_level_name: string | null;
    class_level_name_bn?: string | null;
    class_section_name: string | null;
    roll_number: number | null;
  };
  subjects: MarksheetPaper[];
  final_result_id?: string;
  final_subjects?: {
    code: string;
    name: string;
    full_marks: number;
    final_mark: number;
    raw_mark: number;
    grace: number;
    components: Record<string, number>;
    status: MarkEntryStatus;
    passed: boolean;
    grade: string;
    grade_point: number;
    in_gpa: boolean;
    is_fourth: boolean;
  }[];
  result: {
    scheme: ResultScheme;
    outcome: "pass" | "fail" | "pending";
    gpa: number | string | null;
    gpa_without_fourth: number | string | null;
    grade: string | null;
    failed_subjects: number;
    subjects: CombinedSubject[];
    division?: { name_en: string; name_bn: string } | null;
    suggested_outcome?: string;
    condition_text_en?: string | null;
    condition_text_bn?: string | null;
    reasons?: { code: string; [key: string]: unknown }[];
  } | null;
  positions: Positions | null;
  corrected_at: string | null;
  /** The school's language for printed documents (institute settings). */
  document_locale?: DocumentLocale;
  summary: {
    subject_count: number;
    passed: number;
    failed: number;
    absent: number;
    total_obtained: number | string;
    total_full: number | string;
  };
};

// ---- public check (no login) -------------------------------------------------

export type PublicResultExams = {
  institute: { name: string; slug: string; logo_url: string | null };
  items: {
    id: string;
    name: string;
    exam_type: string | null;
    academic_year_name: string | null;
    published_at: string;
    sections: { id: string; name: string; class_level_name: string }[];
  }[];
};
export type ResultCheckInput = {
  exam_id: string;
  admission_number?: string;
  class_section_id?: string;
  roll_number?: number;
  contact: string;
  send_copy: MessageChannel[];
};
export type ResultCheck = PublishedMarksheet & {
  checked_as: "student" | "guardian";
  copy: {
    sent: MessageChannel[];
    not_sent: { channel: MessageChannel; reason: string }[];
  };
};
export const getPublicResultExams = (slug: string) =>
  call<PublicResultExams>(apiClient.get(`/public/institutes/${slug}/results`));
export const checkResult = (slug: string, body: ResultCheckInput) =>
  call<ResultCheck>(
    apiClient.post(`/public/institutes/${slug}/results/check`, body)
  );

// ---- portal (guardian / student) ----------------------------------------------

export type FamilyResult = {
  exam_id: string;
  name: string;
  exam_type: string | null;
  academic_year_name: string | null;
  published_at: string | null;
  outcome: "pass" | "fail" | "pending";
  scheme: ResultScheme | null;
  gpa: number | string | null;
  grade: string | null;
  total_obtained: number | string;
  total_full: number | string;
  failed_subjects: number;
  positions: Positions | null;
  corrected_at: string | null;
};
export type FamilyChild = {
  id: string;
  name: string;
  /** Bangla name when the school entered one (i18n: the client picks). */
  name_bn: string | null;
  admission_number: string | null;
  class_level_name: string | null;
  class_level_name_bn: string | null;
  class_section_name: string | null;
  roll_number: number | null;
  results: FamilyResult[];
  standing?: {
    class_test_average: {
      name: string;
      name_bn: string | null;
      average_percent: number;
    }[];
    attendance_percent: number | null;
    attendance_minimum_percent: number | null;
    class_tests: {
      id: string;
      subject_name: string;
      subject_name_bn: string | null;
      title: string | null;
      date: string;
      marks: number | null;
      full_marks: number;
      status: string;
    }[];
  } | null;
};
export const getFamilyResults = () =>
  call<{ items: FamilyChild[]; show_positions: boolean }>(
    apiClient.get("/portal/results")
  );
export type ResultCorrection = { id: string; exam_name: string; subject_name: string; part: string; before: number | string | null; after: number | string | null; decided_at: string };
export const getStudentResultCorrections = (studentId: string) =>
  call<{ items: ResultCorrection[] }>(apiClient.get(`/results/students/${studentId}/corrections`));
export const getStudentMarksheet = (studentId: string, examId: string) =>
  call<PublishedMarksheet>(
    apiClient.get(`/results/students/${studentId}/exams/${examId}`)
  );
export const sendResultCopy = (
  examId: string,
  studentId: string,
  channels: MessageChannel[]
) =>
  call<{
    sent: MessageChannel[];
    not_sent: { channel: MessageChannel; reason: string }[];
  }>(
    apiClient.post(`/exams/${examId}/results/send-copy`, {
      student_id: studentId,
      channels,
    })
  );

// ---- class teacher -----------------------------------------------------------

export type ClassTeacherSection = {
  id: string;
  name: string;
  class_level_id: string;
  class_level_name: string | null;
  papers: number;
  submitted: number;
  published_at: string | null;
  ready: boolean;
};
export type ClassTeacherExam = {
  exam_id: string;
  exam_name: string;
  exam_type: string | null;
  academic_year_name: string | null;
  status: string;
  sections: ClassTeacherSection[];
};
export const getClassTeacherResults = () =>
  call<{ items: ClassTeacherExam[] }>(apiClient.get("/teacher/class-results"));
export const getClassTeacherSheet = (examId: string, sectionId: string) =>
  call<
    Tabulation & { section: { id: string; name: string }; exam_name: string }
  >(apiClient.get(`/teacher/class-results/${examId}/sections/${sectionId}`));

// ---- settings ----------------------------------------------------------------

export type ResultSettings = { show_positions: boolean };
export const getResultSettings = () =>
  call<ResultSettings>(apiClient.get("/exams/result-settings"));
export const putResultSettings = (body: ResultSettings) =>
  call<ResultSettings>(apiClient.put("/exams/result-settings", body));
