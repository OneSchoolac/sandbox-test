import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type ExamType =
  | "annual"
  | "half_yearly"
  | "term"
  | "test"
  | "model_test";
export type ExamStatus =
  | "draft"
  | "scheduled"
  | "marks_entry"
  | "published"
  | "cancelled";
export type ExamPhase =
  | "upcoming"
  | "marks_entry"
  | "result_ready"
  | "published"
  | "cancelled";
export type PassBy = "percentage" | "marks";

export type ExamPart = { full_marks: number; pass_mark: number | null };
export type ExamParts = {
  written: ExamPart;
  mcq: ExamPart;
  practical: ExamPart;
};
export type ExamProgress = {
  entered: number;
  total: number;
  percent: number;
  pending_required: number;
  unsubmitted_required: number;
};
export type PaperStatus = "not_started" | "draft" | "submitted" | "reopened";

export type ExamListRow = {
  id: string;
  name: string;
  exam_type: ExamType | null;
  academic_year_id: string;
  academic_year_name: string;
  starts_on: string | null;
  ends_on: string | null;
  publish_on: string | null;
  marks_deadline: string | null;
  status: ExamStatus;
  phase: ExamPhase;
  published_at: string | null;
  class_levels: {
    id: string;
    name: string;
    section_scope?: "all" | "selected";
    published_at?: string | null;
  }[];
  class_section_count: number;
  /** Classes whose results are out (per-class publishing, 2026-12-12). */
  published_class_count: number;
  subject_count: number;
  marks_entry: ExamProgress | null;
};

export type ClassResultProgress = {
  entered: number;
  total: number;
  percent: number;
  pending_required: number;
  unsubmitted_required: number;
  papers: number;
  ready: boolean;
};

export type ExamClass = {
  class_level_id: string;
  class_level_name: string;
  section_scope: "all" | "selected";
  sections: { id: string; name: string }[];
  published_at: string | null;
  /** null before marks entry opens. */
  result: ClassResultProgress | null;
  /** Enrolled students with a missing group or subject choice; they are left
   * out of choice-subject papers until the office completes their subjects. */
  subjects_incomplete: number;
};

export type ExamRule = {
  id: string;
  class_level_id: string;
  subject_id: string;
  subject_code: string;
  subject_name: string;
  exam_date: string | null;
  full_marks: number;
  pass_by: PassBy;
  pass_value: number;
  pass_mark: number;
  parts: ExamParts;
  split: boolean;
  section_count: number;
};

export type ExamDetail = ExamListRow & {
  classes: ExamClass[];
  subjects: ExamRule[];
  last_reminder_at: string | null;
  /** Classes the exam's students move into with no re-admission form attached (warning only). */
  readmission_missing?: string[];
};

export type ExamClassInput = {
  class_level_id: string;
  class_section_ids?: string[] | null;
};
export type ExamRuleInput = {
  class_level_id: string;
  subject_id: string;
  exam_date?: string | null;
  full_marks: number;
  pass_by: PassBy;
  pass_value: number;
  parts: {
    written: { full_marks: number; pass_mark?: number | null };
    mcq: { full_marks: number; pass_mark?: number | null };
    practical: { full_marks: number; pass_mark?: number | null };
  };
  save_as_default: boolean;
};

export type ExamCreateInput = {
  academic_year_id: string;
  name: string;
  exam_type: ExamType;
  starts_on: string;
  ends_on: string;
  publish_on: string;
  classes: ExamClassInput[];
  subjects: ExamRuleInput[];
  status: "draft" | "scheduled";
};

export type SubjectDefault = Omit<
  ExamRule,
  "id" | "exam_date" | "section_count"
> & {
  source: "class_default" | "institute" | "directory";
};

export type EntryProgressRow = {
  class_level_id: string;
  class_level_name: string;
  class_section_id: string;
  class_section_name: string;
  subject_id: string;
  subject_code: string;
  subject_name: string;
  teacher_profile_id: string | null;
  teacher_name: string | null;
  required: boolean;
  total: number;
  entered: number;
  pending: number;
  percent: number;
  paper_status: PaperStatus;
  last_saved_at: string | null;
  submitted_at: string | null;
};

export type MarkEntryStatus = "pending" | "entered" | "absent" | "exempt";
export type MarkParts = {
  written: number | null;
  mcq: number | null;
  practical: number | null;
};

export type ExamSubjectPaper = {
  id: string;
  exam_id: string;
  rule_id: string;
  class_section_id: string;
  subject_id: string;
  teacher_profile_id: string | null;
  exam_date: string | null;
  full_marks: number;
  pass_mark: number;
  parts: ExamParts;
  split: boolean;
  /** "descriptive": rate each child instead of entering marks (PRD 11 step 5). */
  result_scheme?: ResultScheme;

  locked: boolean;
  status: PaperStatus;
  last_saved_at: string | null;
  submitted_at: string | null;
  submitted_by_name: string | null;
  reopen: PaperReopen | null;
};

/** An admin unlocked a submitted paper: whole (`student_ids` null) or some rows. */
export type PaperReopen = {
  id: string;
  reason: string;
  student_ids: string[] | null;
  whole_paper: boolean;
  reopened_at: string;
  reopened_by_name: string | null;
};
export type PaperReopenHistory = PaperReopen & {
  closed_at: string | null;
  closed_by_name: string | null;
  outcome: "resubmitted" | "cancelled" | null;
};

export type StudentMarkRow = {
  student_id: string;
  admission_number: string | null;
  name: string;
  roll_number: number | null;
  marks_obtained: number | null;
  parts: MarkParts | null;
  passed: boolean | null;
  entry_status: MarkEntryStatus;
  grade: string | null;
  grade_point: number | null;
  teacher_note: string | null;
  /** Descriptive (pre-primary) classes: the rating instead of marks. */
  rating?: MarkRating | null;
  outcome?: "pass" | "fail" | "absent" | "exempt" | "rated" | null;

  answer_scripts: AnswerScriptReference[];
  editable: boolean;
  pending_change_parts: MarkChangePart[];
};

export type AnswerScriptReference = {
  id: string;
  page_number: number;
  original_name: string;
};

/** Planned backend handoff B1. Kept here so integration does not reshape the page. */
export type TeacherResultPaperSummary = Omit<
  EntryProgressRow,
  "total" | "percent"
> & {
  students: number;
  exam_id: string;
  exam_subject_id: string;
  absent: number;
  answer_script_pages: number;
  locked: boolean;
  status: PaperStatus;
  last_saved_at: string | null;
  submitted_at: string | null;
  reopened_at: string | null;
};

export type TeacherResultOverview = {
  exams: Array<
    Pick<
      ExamListRow,
      | "id"
      | "name"
      | "status"
      | "academic_year_name"
      | "starts_on"
      | "ends_on"
      | "marks_deadline"
      | "published_at"
    > & {
      entered: number;
      total: number;
      percent: number;
      papers: number;
      submitted_papers: number;
      draft_papers: number;
      not_started_papers: number;
      reopened_papers: number;
      answer_script_pages: number;
    }
  >;
  selected_exam_id: string | null;
  papers: TeacherResultPaperSummary[];
  grade_bands: Array<GradeBand & { max_percent: number }>;
};

/** Planned backend handoff B3. No API call is exposed until the endpoint exists. */
export type AnswerScriptUploadItem = Omit<
  AnswerScriptReference,
  "page_number"
> & {
  original_name: string;
  status: "matched" | "unmatched";
  student_id: string | null;
  roll_number: number | null;
  page_number: number | null;
  size_bytes: number;
  content_type: "image/jpeg" | "image/png";
  content_url: string;
  download_url: string;
  created_at?: string;
  uploaded_by_name?: string;
};

/** Planned backend handoff B4. */
export type PaperSubmission = {
  exam_subject_id: string;
  status: "submitted";
  submitted_at: string;
  submitted_by: { membership_id: string; name: string };
  summary: {
    students: number;
    entered: number;
    absent: number;
    passed: number;
    failed: number;
    students_with_scripts: number;
    missing_script_rolls: number[];
  };
};

export type MarkChangePart =
  | "written"
  | "mcq"
  | "practical"
  | "total"
  | "entry_status";
export type MarkChangeValue = number | "absent" | "exempt";
export type MarkChangeRequestInput = {
  student_id: string;
  part: MarkChangePart;
  proposed_value: MarkChangeValue;
  reason: string;
};

/** Planned backend handoff B6. */
export type MarkChangeRequest = MarkChangeRequestInput & {
  id: string;
  exam_id: string;
  exam_subject_id: string;
  student_name: string;
  roll_number: number | null;
  current_value: MarkChangeValue | null;
  current_total: number | null;
  proposed_total: number | null;
  proposed_grade: string | null;
  proposed_outcome: "pass" | "fail" | "absent" | "exempt";
  status: "pending" | "approved" | "rejected";
  requested_at: string;
  decided_at: string | null;
  decided_by_name: string | null;
  decision_note: string | null;
  requested_by_name: string | null;
  /** Present in the admin's exam-wide list. */
  class_level_name?: string;
  class_section_id?: string;
  class_section_name?: string;
  subject_id?: string;
  subject_name?: string;
};

export type MarksSheet = {
  exam: {
    id: string;
    name: string;
    status: ExamStatus;
    academic_year_name: string | null;
    marks_deadline: string | null;
    published_at: string | null;
  };
  exam_subject: ExamSubjectPaper;
  items: StudentMarkRow[];
};

/** Extra fields of a 409 from `publish-results` (`marks_incomplete` / `papers_not_submitted`). */
export type PublishBlocked = {
  pending_entries: number;
  unsubmitted_papers: number;
  papers: {
    exam_subject_id: string;
    class_section_id: string;
    subject_id: string;
    paper: string;
    status: PaperStatus;
    teacher_name: string | null;
  }[];
};

/** Pre-primary report card scale (PRD 11 step 5). */
export type MarkRating =
  | "excellent"
  | "very_good"
  | "good"
  | "needs_improvement";

export type MarkInput = {
  rating?: MarkRating | null;
  student_id: string;
  marks_obtained?: number | null;
  parts?: MarkParts | null;
  entry_status: Exclude<MarkEntryStatus, "pending">;
  teacher_note?: string | null;
};

export type MarksPutResponse = {
  saved: number;
  pending: number;
  row_errors: { student_id: string | null; errors: string[] }[];

  saved_at?: string;
};

export type GradeBand = {
  min_percent: number;
  grade: string;
  grade_point: number;
};
export type GradeBands = {
  source: "default" | "institute";
  items: GradeBand[];
};

export type PublishedResultRow = {
  student_id: string;
  student_name: string;
  class_section_id: string;
  class_section_name: string;
  subject_id: string;
  subject_code: string;
  subject_name: string;
  marks_obtained: number | null;
  parts: MarkParts | null;
  entry_status: Exclude<MarkEntryStatus, "pending">;
  full_marks: number;
  pass_mark: number;
  paper_parts: ExamParts;
  outcome: "pass" | "fail" | "absent" | "exempt";
  grade: string | null;
  grade_point: number | null;
};

export type PublishedResults = {
  items: PublishedResultRow[];
  total: number;
  page: number;
  page_size: number;
  summary: Record<"pass" | "fail" | "absent" | "exempt", number>;
};

export type ExamCounts = Record<"all" | ExamPhase, number>;
export type ExamList = {
  items: ExamListRow[];
  total: number;
  page: number;
  page_size: number;
  counts: ExamCounts;
};

export const listExams = (params: {
  academic_year_id?: string;
  phase?: ExamPhase;
  q?: string;
  page?: number;
  page_size?: number;
}) => call<ExamList>(apiClient.get("/exams", { params }));
export const getExam = (id: string) =>
  call<ExamDetail>(apiClient.get(`/exams/${id}`));
export const getSubjectDefaults = (
  classLevelIds: string[],
  classSectionIds: string[]
) => {
  const params = new URLSearchParams();
  classLevelIds.forEach((id) => params.append("class_level_id", id));
  classSectionIds.forEach((id) => params.append("class_section_id", id));
  return call<{ items: SubjectDefault[] }>(
    apiClient.get(`/exams/subject-defaults?${params.toString()}`)
  );
};
export const createExam = (body: ExamCreateInput) =>
  call<ExamDetail>(apiClient.post("/exams", body));
export async function updateExamSetup(id: string, body: ExamCreateInput) {
  await patchExam(id, {
    name: body.name,
    exam_type: body.exam_type,
    starts_on: body.starts_on,
    ends_on: body.ends_on,
    publish_on: body.publish_on,
    status: body.status,
  });
  await call<ExamDetail>(
    apiClient.put(`/exams/${id}/classes`, { classes: body.classes })
  );
  return call<ExamDetail>(
    apiClient.put(`/exams/${id}/subjects`, { subjects: body.subjects })
  );
}
export const patchExam = (
  id: string,
  body: Partial<
    Pick<
      ExamCreateInput,
      "name" | "exam_type" | "starts_on" | "ends_on" | "publish_on"
    >
  > & { status?: "draft" | "scheduled" | "cancelled" }
) => call<ExamDetail>(apiClient.patch(`/exams/${id}`, body));
export const deleteExam = (id: string) =>
  call<void>(apiClient.delete(`/exams/${id}`));
export const duplicateExam = (id: string, academicYearId: string) =>
  call<{
    exam: ExamDetail;
    skipped: { class_levels: unknown[]; subjects: unknown[] };
  }>(
    apiClient.post(`/exams/${id}/duplicate`, {
      academic_year_id: academicYearId,
    })
  );
export const openMarksEntry = (id: string) =>
  call<ExamDetail>(apiClient.post(`/exams/${id}/open-marks-entry`));
export const listEntryProgress = (id: string) =>
  call<{ exam_id: string; items: EntryProgressRow[] }>(
    apiClient.get(`/exams/${id}/entry-progress`)
  );
export const getMarks = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<MarksSheet>(
    apiClient.get(
      `/exams/${examId}/sections/${sectionId}/subjects/${subjectId}/marks`
    )
  );
export const putMarks = (
  examId: string,
  sectionId: string,
  subjectId: string,
  marks: MarkInput[]
) =>
  call<MarksPutResponse>(
    apiClient.put(
      `/exams/${examId}/sections/${sectionId}/subjects/${subjectId}/marks`,
      { marks }
    )
  );
export const getGradeBands = () =>
  call<GradeBands>(apiClient.get("/exams/grade-bands"));
export const getPublishedResults = (
  examId: string,
  params: {
    class_section_id?: string;
    subject_id?: string;
    q?: string;
    outcome?: "pass" | "fail" | "absent" | "exempt";
    page?: number;
    page_size?: number;
  }
) =>
  call<PublishedResults>(apiClient.get(`/exams/${examId}/results`, { params }));
export const remindTeachers = (id: string) =>
  call<{
    message_count: number;
    recipients: unknown[];
    unassigned_papers: number;
    next_allowed_at: string;
  }>(apiClient.post(`/exams/${id}/reminders`, {}));
export type MessageChannel = "sms" | "whatsapp" | "email";
export type PublishNotify = {
  notify: boolean;
  channels: MessageChannel[];
  language: "en" | "bn";
};
export type PublishNotice =
  | {
      sent: true;
      message_id: string;
      unreachable: number;
      quota_ok: boolean;
      stats: { queued: number; skipped: number };
    }
  | { sent: false; error: string; message: string };
export type PublishResponse = ExamDetail & { notice?: PublishNotice };
export const publishResults = (id: string, notify?: PublishNotify) =>
  call<PublishResponse>(
    apiClient.post(`/exams/${id}/publish-results`, notify ?? null)
  );
export const publishClassResults = (
  id: string,
  classLevelId: string,
  notify?: PublishNotify
) =>
  call<PublishResponse>(
    apiClient.post(
      `/exams/${id}/classes/${classLevelId}/publish-results`,
      notify ?? null
    )
  );

export type TabulationCell = {
  rating?: MarkRating | null;
  marks_obtained: number | null;
  parts: MarkParts | null;
  entry_status: MarkEntryStatus;
  passed: boolean | null;
  grade: string | null;
  grade_point: number | null;
};
/** PRD 11 step 4: paired papers graded as one subject, 4th subject, GPA / letters. */
export type ResultScheme =
  | "gpa"
  | "letter"
  | "division"
  | "descriptive"
  | "class";
export type CombinedSubject = {
  code: string;
  name: string;
  papers: number;
  full_marks: number;
  marks_obtained: number | null;
  entry_status: MarkEntryStatus;
  passed: boolean | null;
  grade: string | null;
  grade_point: number | null;
  in_gpa: boolean;
  is_fourth: boolean;
  subject_ids: string[];
};
export type StudentResult = {
  scheme: ResultScheme;
  outcome: "pass" | "fail" | "pending";
  gpa: number | null;
  gpa_without_fourth: number | null;
  grade: string | null;
  failed_subjects: number;
  subjects: CombinedSubject[];
};
export type TabulationRow = {
  student_id: string;
  name: string;
  admission_number: string | null;
  class_section_id: string;
  class_section_name: string;
  roll_number: number | null;
  marks: Record<string, TabulationCell>;
  total_obtained: number;
  total_full: number;
  percent: number | null;
  failed_subjects: number;
  pending_subjects: number;
  outcome: "pass" | "fail" | "pending";
  result: StudentResult;
  /** Passed students only (PRD 08, 2026-12-13); the class ranks every section. */
  class_position: number | null;
  section_position: number | null;
};
export type Tabulation = {
  exam_id: string;
  class_level_id: string;
  published_at: string | null;
  sections: { id: string; name: string }[];
  subjects: {
    id: string;
    code: string;
    name: string;
    full_marks: number;
    pass_mark: number;
  }[];
  items: TabulationRow[];
  summary: {
    students: number;
    pass: number;
    fail: number;
    pending: number;
    average_percent: number | null;
    highest_percent: number | null;
    average_gpa: number | null;
    gpa_5: number;
  };
  result_scheme: ResultScheme;
};
export type ResultView = {
  id: string;
  created_at: string;
  via: "public" | "portal";
  student_id: string | null;
  student_name: string | null;
  credential_type: "phone" | "email" | "login" | null;
  credential: string | null;
  matched: boolean;
  matched_as: "student" | "guardian" | null;
  matched_name: string | null;
  sent_channels: string[] | null;
  ip: string | null;
};
export type ResultViews = {
  items: ResultView[];
  total: number;
  page: number;
  page_size: number;
  summary: {
    checks: number;
    students_checked: number;
    failed_attempts: number;
  };
};
export const getResultViews = (
  examId: string,
  params: {
    matched?: boolean;
    class_level_id?: string;
    page?: number;
    page_size?: number;
  }
) =>
  call<ResultViews>(apiClient.get(`/exams/${examId}/result-views`, { params }));
export const getTabulation = (
  examId: string,
  classLevelId: string,
  classSectionId?: string
) =>
  call<Tabulation>(
    apiClient.get(`/exams/${examId}/classes/${classLevelId}/tabulation`, {
      params: { class_section_id: classSectionId },
    })
  );

const paperPath = (examId: string, sectionId: string, subjectId: string) =>
  `/exams/${examId}/sections/${sectionId}/subjects/${subjectId}`;
export type TeacherPaperParams = {
  q?: string;
  paper_status?: "not_started" | "draft" | "submitted" | "reopened";
  sort_by?: "class_subject" | "students" | "entered" | "status";
  sort_order?: "asc" | "desc";
};
export const getTeacherResults = (
  examId?: string,
  params: TeacherPaperParams = {}
) =>
  call<TeacherResultOverview>(
    apiClient.get("/teacher/results", {
      params: { ...(examId ? { exam_id: examId } : {}), ...params },
    })
  );
export const submitPaper = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<PaperSubmission>(
    apiClient.post(`${paperPath(examId, sectionId, subjectId)}/submit`, {
      confirmed: true,
    })
  );
export const uploadAnswerScripts = (
  examId: string,
  sectionId: string,
  subjectId: string,
  files: File[],
  studentId?: string
) => {
  const data = new FormData();
  files.forEach((file) => data.append("files", file));
  if (studentId) data.append("student_id", studentId);
  return call<{
    items: AnswerScriptUploadItem[];
    rejected: { original_name: string; reason: string }[];
  }>(
    apiClient.post(
      `${paperPath(examId, sectionId, subjectId)}/answer-scripts`,
      data,
      { headers: { "Content-Type": undefined } }
    )
  );
};
export const listAnswerScripts = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<{ items: AnswerScriptUploadItem[]; locked: boolean }>(
    apiClient.get(`${paperPath(examId, sectionId, subjectId)}/answer-scripts`)
  );
export const assignAnswerScript = (
  examId: string,
  sectionId: string,
  subjectId: string,
  scriptId: string,
  studentId: string
) =>
  call<AnswerScriptUploadItem>(
    apiClient.patch(
      `${paperPath(examId, sectionId, subjectId)}/answer-scripts/${scriptId}`,
      { student_id: studentId }
    )
  );
export const deleteAnswerScript = (
  examId: string,
  sectionId: string,
  subjectId: string,
  scriptId: string
) =>
  call<void>(
    apiClient.delete(
      `${paperPath(examId, sectionId, subjectId)}/answer-scripts/${scriptId}`
    )
  );
export const createMarkChangeRequest = (
  examId: string,
  sectionId: string,
  subjectId: string,
  body: MarkChangeRequestInput
) =>
  call<MarkChangeRequest>(
    apiClient.post(
      `${paperPath(examId, sectionId, subjectId)}/change-requests`,
      body
    )
  );
export const listPaperChangeRequests = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<{ items: MarkChangeRequest[] }>(
    apiClient.get(`${paperPath(examId, sectionId, subjectId)}/change-requests`)
  );
export const listExamChangeRequests = (examId: string) =>
  call<{
    items: MarkChangeRequest[];
    counts: Record<MarkChangeRequest["status"], number>;
  }>(apiClient.get(`/exams/${examId}/change-requests`));
export const decideMarkChangeRequest = (
  examId: string,
  requestId: string,
  decision: "approve" | "reject",
  note?: string
) =>
  call<MarkChangeRequest>(
    apiClient.post(
      `/exams/${examId}/change-requests/${requestId}/${decision}`,
      { note: note || null }
    )
  );
type ReopenResult = {
  exam_subject_id: string;
  status: PaperStatus;
  locked: boolean;
};
export const reopenPaper = (
  examId: string,
  sectionId: string,
  subjectId: string,
  reason: string,
  studentIds?: string[]
) =>
  call<ReopenResult & { reopen: PaperReopen }>(
    apiClient.post(`${paperPath(examId, sectionId, subjectId)}/reopen`, {
      reason,
      student_ids: studentIds?.length ? studentIds : null,
    })
  );
export const cancelPaperReopen = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<
    ReopenResult & {
      changed_during_reopen: boolean;
      reopen: PaperReopenHistory;
    }
  >(apiClient.post(`${paperPath(examId, sectionId, subjectId)}/reopen/cancel`));
export const listPaperReopens = (
  examId: string,
  sectionId: string,
  subjectId: string
) =>
  call<{ items: PaperReopenHistory[] }>(
    apiClient.get(`${paperPath(examId, sectionId, subjectId)}/reopens`)
  );
