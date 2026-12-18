// Result policy (spec docs/specs/result-policy, #69; backend
// `application/services/assessments/result_policy.py`). The school uses
// `/results/policy`; the Owner the same screens under
// `/platform/institutes/{id}/result-policy`, and the preset library under
// `/platform/result-presets`.
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export const POLICY_SECTIONS = [
  "components",
  "missing_exam",
  "pass_rules",
  "attendance",
  "grace",
  "grading",
  "promotion",
  "merit",
] as const;
export type PolicySection = (typeof POLICY_SECTIONS)[number];

export const EXAM_TYPES = [
  "annual",
  "half_yearly",
  "term",
  "test",
  "model_test",
] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

type ComponentBase = {
  key: string;
  label_en?: string | null;
  label_bn?: string | null;
  mode: "weight" | "add";
  weight?: number | null;
  scale_to?: number | null;
};
export type ExamComponent = ComponentBase & {
  kind: "exam";
  exam_type?: ExamType | null;
  exam_id?: string | null;
};
export type ClassTestComponent = ComponentBase & {
  kind: "class_tests";
  aggregate: "all" | "average" | "best_n";
  best_n?: number | null;
};
export type ManualComponent = ComponentBase & {
  kind: "manual";
  max_marks: number;
  entered_by: "subject_teacher" | "class_teacher";
  counted: boolean;
};
export type PolicyComponent =
  | ExamComponent
  | ClassTestComponent
  | ManualComponent;

export type AttendanceBand = { min_percent: number; marks: number };
export type DivisionBand = {
  min_percent: number;
  name_en: string;
  name_bn: string;
  passed: boolean;
};

export type PolicyDocument = {
  components: PolicyComponent[];
  missing_exam: { excused_absence: "rescale" | "count_zero" };
  pass_rules: {
    pass_percent: number;
    annual_pass_required: boolean;
    core_subject_ids: string[];
    must_pass_not_counted_subject_ids: string[];
  };
  attendance: {
    marks_mode: "off" | "bands" | "deduction";
    apply_to: "each_subject" | "total";
    bands: AttendanceBand[];
    deduction_below_percent: number | null;
    deduction_step_percent: number | null;
    deduction_marks_per_step: number | null;
    deduction_max_marks: number | null;
    minimum_percent: number | null;
  };
  grace: {
    enabled: boolean;
    per_subject: number;
    max_subjects: number;
    max_total: number;
    reach: "pass" | "grade_edge";
  };
  grading: {
    scheme: "class" | "gpa" | "letter" | "division" | "descriptive";
    gpa_bands:
      | { min_percent: number; grade: string; grade_point: number }[]
      | null;
    letter_bands: { min_percent: number; grade: string }[] | null;
    division_bands: DivisionBand[] | null;
  };
  promotion: {
    conditional_enabled: boolean;
    max_failed_subjects: number;
    min_final_percent: number | null;
    condition_text_en: string;
    condition_text_bn: string;
  };
  merit: {
    source: "final" | "annual";
    failed_students: "none" | "after_passed";
  };
};
export type PolicyOverride = Partial<PolicyDocument>;
export type SectionSource = "class" | "institute" | "platform";

export type PresetRef = { id: string; name_en: string; name_bn: string };
export type Preset = PresetRef & {
  document: PolicyDocument;
  is_active: boolean;
  sort_order: number;
  updated_at: string | null;
};

export type PolicyYear = { id: string; name: string; is_current: boolean };
export type PolicyClass = {
  id: string;
  name: string;
  name_bn: string | null;
  override_sections: PolicySection[];
  updated_at: string | null;
};
export type ExamChoice = {
  id: string;
  name: string;
  exam_type: ExamType | null;
  class_level_ids: string[];
};
export type SubjectChoice = {
  id: string;
  name_en: string;
  name_bn: string | null;
  code: string;
  class_level_ids: string[];
};

export type PolicyOverview = {
  year: PolicyYear | null;
  years: PolicyYear[];
  editable: boolean;
  platform_default: PolicyDocument;
  default: {
    id: string;
    document: PolicyDocument;
    source_preset: PresetRef | null;
    updated_at: string | null;
  } | null;
  classes: PolicyClass[];
  copy_from: { id: string; name: string } | null;
  choices: { exams: ExamChoice[]; subjects: SubjectChoice[] };
};

export type ClassPolicy = {
  class: { id: string; name: string; name_bn: string | null };
  year: { id: string; name: string };
  override: PolicyOverride | null;
  effective: PolicyDocument;
  sources: Record<PolicySection, SectionSource>;
};

/** Where the policy lives: the school's own, or one institute's for the Owner. */
export const policyBase = (instituteId?: string) =>
  instituteId
    ? `/platform/institutes/${instituteId}/result-policy`
    : "/results/policy";

export const getPolicyOverview = (instituteId?: string, yearId?: string) =>
  call<PolicyOverview>(
    apiClient.get(
      yearId
        ? `${policyBase(instituteId)}/years/${yearId}`
        : policyBase(instituteId)
    )
  );

export const getPolicyPresets = (instituteId?: string) =>
  call<{ items: Preset[] }>(
    apiClient.get(`${policyBase(instituteId)}/presets`)
  );

export const saveDefaultPolicy = (
  yearId: string,
  body: { document: PolicyDocument; preset_id?: string | null },
  instituteId?: string
) =>
  call<PolicyOverview>(
    apiClient.put(`${policyBase(instituteId)}/years/${yearId}/default`, body)
  );

export const copyPolicy = (
  yearId: string,
  fromYearId: string,
  instituteId?: string
) =>
  call<PolicyOverview>(
    apiClient.post(`${policyBase(instituteId)}/years/${yearId}/copy`, {
      from_year_id: fromYearId,
    })
  );

const classPath = (yearId: string, levelId: string, instituteId?: string) =>
  `${policyBase(instituteId)}/years/${yearId}/classes/${levelId}`;

export const getClassPolicy = (
  yearId: string,
  levelId: string,
  instituteId?: string
) => call<ClassPolicy>(apiClient.get(classPath(yearId, levelId, instituteId)));

export const saveClassPolicy = (
  yearId: string,
  levelId: string,
  document: PolicyOverride,
  instituteId?: string
) =>
  call<ClassPolicy>(
    apiClient.put(classPath(yearId, levelId, instituteId), { document })
  );

export const deleteClassPolicy = (
  yearId: string,
  levelId: string,
  instituteId?: string
) =>
  call<ClassPolicy>(apiClient.delete(classPath(yearId, levelId, instituteId)));

// ---------------------------------------------------------------- Owner presets

export type PresetInput = {
  name_en: string;
  name_bn: string;
  document: PolicyDocument;
  is_active?: boolean;
};

export const listPresets = () =>
  call<{ items: Preset[] }>(apiClient.get("/platform/result-presets"));
export const createPreset = (body: PresetInput) =>
  call<Preset>(apiClient.post("/platform/result-presets", body));
export const updatePreset = (id: string, body: Partial<PresetInput>) =>
  call<Preset>(apiClient.put(`/platform/result-presets/${id}`, body));
