import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";
import type { PolicyComponent } from "./resultPolicyService";

export type FinalCard = {
  class_level_id: string;
  class_level_name: string;
  status: "waiting" | "ready" | "published";
  missing: string[];
  published_at: string | null;
};
export type FinalSubject = {
  key: string;
  code: string;
  name: string;
  components: Record<string, number>;
  raw_mark: number;
  grace: number;
  final_mark: number;
  full_marks: number;
  passed: boolean;
  grade: string;
  report_only?: Record<string, number | null>;
};
export type FinalStudent = {
  student_id: string;
  name: string;
  roll_number: number | null;
  class_section_id: string;
  subjects: FinalSubject[];
  outcome: "pass" | "fail" | "pending";
  gpa: number | null;
  total_obtained: number;
  class_position: number | null;
  section_position: number | null;
  needs_approval?: boolean;
  attendance_percent?: number | null;
  attendance_marks?: number;
  reasons?: Array<string | { code: string; [key: string]: unknown }>;
  report_only?: Record<string, number | null>;
};
export type FinalSheet = {
  year_id: string;
  class_level_id: string;
  class_level_name: string;
  status: FinalCard["status"];
  missing: string[];
  published_at: string | null;
  components: PolicyComponent[];
  items: FinalStudent[];
  summary: { students: number; pass: number; fail: number };
};
const base = (yearId: string) => `/results/final/years/${yearId}`;
export const getFinalCards = (yearId: string) =>
  call<{ year_id: string; items: FinalCard[] }>(apiClient.get(base(yearId)));
export const getFinalSheet = (yearId: string, levelId: string) =>
  call<FinalSheet>(apiClient.get(`${base(yearId)}/classes/${levelId}`));
export const publishFinal = (yearId: string, levelId: string) =>
  call<FinalSheet>(
    apiClient.post(`${base(yearId)}/classes/${levelId}/publish`)
  );

export type ManualGridChoice = {
  section_id: string;
  section_name: string;
  class_level_id: string;
  component_key: string;
  label: string;
  subject_id: string | null;
  subject_name: string | null;
  max_marks: number;
  counted: boolean;
};
export type ManualGrid = {
  component_key: string;
  max_marks: number;
  counted: boolean;
  items: {
    student_id: string;
    name: string;
    roll_number: number | null;
    marks: number | null;
  }[];
};
const manualPath = (yearId: string, choice: ManualGridChoice) =>
  `${base(yearId)}/sections/${choice.section_id}/manual/${choice.component_key}`;
const manualParams = (choice: ManualGridChoice) =>
  choice.subject_id ? { subject_id: choice.subject_id } : {};
export const getManualChoices = (yearId: string) =>
  call<{ items: ManualGridChoice[] }>(apiClient.get(`${base(yearId)}/manual`));
export const getManualGrid = (yearId: string, choice: ManualGridChoice) =>
  call<ManualGrid>(
    apiClient.get(manualPath(yearId, choice), { params: manualParams(choice) })
  );
export const saveManualGrid = (
  yearId: string,
  choice: ManualGridChoice,
  items: { student_id: string; marks: number | null }[]
) =>
  call<ManualGrid>(
    apiClient.put(
      manualPath(yearId, choice),
      { items },
      { params: manualParams(choice) }
    )
  );
