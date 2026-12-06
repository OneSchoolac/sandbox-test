import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type ExamType = "annual" | "half_yearly" | "term" | "test" | "model_test";
export type ExamStatus = "draft" | "scheduled" | "marks_entry" | "published" | "cancelled";
export type ExamPhase = "upcoming" | "marks_entry" | "result_ready" | "published" | "cancelled";
export type PassBy = "percentage" | "marks";

export type ExamPart = { full_marks: number; pass_mark: number | null };
export type ExamParts = { written: ExamPart; mcq: ExamPart; practical: ExamPart };
export type ExamProgress = { entered: number; total: number; percent: number; pending_required: number };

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
  class_levels: { id: string; name: string; section_scope?: "all" | "selected" }[];
  class_section_count: number;
  subject_count: number;
  marks_entry: ExamProgress | null;
};

export type ExamClass = {
  class_level_id: string;
  class_level_name: string;
  section_scope: "all" | "selected";
  sections: { id: string; name: string }[];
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
};

export type ExamClassInput = { class_level_id: string; class_section_ids?: string[] | null };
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

export type SubjectDefault = Omit<ExamRule, "id" | "exam_date" | "section_count"> & {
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
};

export type ExamCounts = Record<"all" | ExamPhase, number>;
export type ExamList = { items: ExamListRow[]; total: number; page: number; page_size: number; counts: ExamCounts };

export const listExams = (params: { academic_year_id?: string; phase?: ExamPhase; q?: string; page?: number; page_size?: number }) =>
  call<ExamList>(apiClient.get("/exams", { params }));
export const getExam = (id: string) => call<ExamDetail>(apiClient.get(`/exams/${id}`));
export const getSubjectDefaults = (classLevelIds: string[], classSectionIds: string[]) => {
  const params = new URLSearchParams();
  classLevelIds.forEach((id) => params.append("class_level_id", id));
  classSectionIds.forEach((id) => params.append("class_section_id", id));
  return call<{ items: SubjectDefault[] }>(apiClient.get(`/exams/subject-defaults?${params.toString()}`));
};
export const createExam = (body: ExamCreateInput) => call<ExamDetail>(apiClient.post("/exams", body));
export async function updateExamSetup(id: string, body: ExamCreateInput) {
  await patchExam(id, { name: body.name, exam_type: body.exam_type, starts_on: body.starts_on, ends_on: body.ends_on, publish_on: body.publish_on, status: body.status });
  await call<ExamDetail>(apiClient.put(`/exams/${id}/classes`, { classes: body.classes }));
  return call<ExamDetail>(apiClient.put(`/exams/${id}/subjects`, { subjects: body.subjects }));
}
export const patchExam = (id: string, body: Partial<Pick<ExamCreateInput, "name" | "exam_type" | "starts_on" | "ends_on" | "publish_on">> & { status?: "draft" | "scheduled" | "cancelled" }) =>
  call<ExamDetail>(apiClient.patch(`/exams/${id}`, body));
export const deleteExam = (id: string) => call<void>(apiClient.delete(`/exams/${id}`));
export const duplicateExam = (id: string, academicYearId: string) =>
  call<{ exam: ExamDetail; skipped: { class_levels: unknown[]; subjects: unknown[] } }>(apiClient.post(`/exams/${id}/duplicate`, { academic_year_id: academicYearId }));
export const openMarksEntry = (id: string) => call<ExamDetail>(apiClient.post(`/exams/${id}/open-marks-entry`));
export const listEntryProgress = (id: string) => call<{ exam_id: string; items: EntryProgressRow[] }>(apiClient.get(`/exams/${id}/entry-progress`));
export const remindTeachers = (id: string) => call<{ message_count: number; recipients: unknown[]; unassigned_papers: number; next_allowed_at: string }>(apiClient.post(`/exams/${id}/reminders`, {}));
export const publishResults = (id: string) => call<ExamDetail>(apiClient.post(`/exams/${id}/publish-results`));
