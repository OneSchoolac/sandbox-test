// Institute school-domain API (backend ARD 0004 §2–3): academic setup,
// subjects and students. The institute always comes from the session; no
// route takes an institute id.
import { apiClient } from "../clients/apiClient";
import type { Amendment } from "./calendarService";
import { call } from "./identityService";
import { downloadCsv } from "./platformService";
import type { ApiUser, LoginRow } from "./usersService";

export type ListPage<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

// ---------------------------------------------------------------- academic

export type YearStatus = "draft" | "published" | "closed";

export type RollMethod = "merit" | "readmission";

export type ApiAcademicYear = {
  id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  is_current: boolean;
  /** Calendar status (docs/prd/dashboard/10-academic-calendar.md). */
  status: YearStatus;
  /** Latest published revision; null while a draft. */
  revision: number | null;
  published_at: string | null;
  closed_at: string | null;
  /** School days for everyone, by the calendar (draft entries included for drafts). */
  school_days: number;
  rolled_from_id?: string | null;
  /** How rolls are set for students entering this year (PRD 12 Y3). */
  roll_method?: RollMethod;
  /** Students still placed in this year with no year-end decision (PRD 12 Y1). */
  undecided_students?: number;
};

export type YearPatch = {
  name?: string;
  starts_on?: string;
  ends_on?: string;
  roll_method?: RollMethod;
  amendment?: Amendment;
};

export type DepartmentLevel = "primary" | "secondary" | "higher";

export type ApiDepartment = {
  id: string;
  code: string;
  name: string;
  name_bn: string | null;
  level: DepartmentLevel | null;
  groups: string[];
  /** Teacher profile id (ARD 0004: teachers are profiles, login optional). */
  head_teacher_profile_id: string | null;
  sort_order: number;
};

export type DepartmentBody = {
  code?: string;
  name: string;
  name_bn?: string | null;
  level: DepartmentLevel;
  groups: string[];
  head_teacher_profile_id: string | null;
  sort_order?: number;
};

/** A class (grade/form) in the institute, e.g. "Class 9 · Science". */
export type ApiClassLevel = {
  id: string;
  code: string;
  name: string;
  name_bn: string | null;
  sort_order: number;
  department_id: string | null;
  seats_per_section: number | null;
  /** False: taught as one group; its single yearly section is never shown. */
  uses_sections: boolean;
};

export type ClassLevelBody = {
  code: string;
  name: string;
  sort_order: number;
  department_id: string | null;
  seats_per_section: number | null;
  uses_sections?: boolean;
};


/** A section of a class in one academic year. */
export type ApiSection = {
  id: string;
  academic_year_id: string;
  class_level_id: string;
  name: string;
  /** Current class teacher's profile id. */
  class_teacher_profile_id: string | null;
  /** Students enrolled now. */
  student_count: number;
  /** The class finished its year end: no new students (next year instead). */
  promoted?: boolean;
};

export type ApiSectionSubject = {
  subject_id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  is_required: boolean;
};

export type SubjectLevel =
  | "pre_primary"
  | "primary"
  | "secondary"
  | "higher_secondary";
export type SubjectGroup =
  | "common"
  | "science"
  | "business"
  | "humanities"
  | "general"
  | "mujabbid";
export type SubjectType = "compulsory" | "group" | "fourth" | "optional";

export type ApiDirectorySubject = {
  id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  level: SubjectLevel;
  group: SubjectGroup;
  type: SubjectType;
  full_marks: number | null;
  pass_mark: number | null;
  practical_marks: number | null;
  /** The institute's own subject, not from the OneSchool directory. */
  custom?: boolean;
};

export type ApiInstituteSubject = ApiDirectorySubject & {
  /** "33%" or "17 of 50"; null → the directory default. */
  pass_mark_label: string | null;
  has_marks: boolean;
  class_level_ids: string[];
  /** Teachers assigned to it in the current year's sections. */
  teacher_count: number;
};

/** Current year's section-subject offerings that have a teacher. */
export type SubjectCoverage = {
  academic_year_id: string | null;
  assigned: number;
  total: number;
};

const all = <T>(path: string, params?: Record<string, unknown>) =>
  call<ListPage<T>>(apiClient.get(path, { params }));

export const listAcademicYears = () => all<ApiAcademicYear>("/academic-years");
export const createAcademicYear = (
  body: Pick<ApiAcademicYear, "name" | "starts_on" | "ends_on">
) => call<ApiAcademicYear>(apiClient.post("/academic-years", body));
export const updateAcademicYear = (id: string, body: YearPatch) =>
  call<ApiAcademicYear>(apiClient.patch(`/academic-years/${id}`, body));
export const makeYearCurrent = (id: string) =>
  call<ApiAcademicYear>(apiClient.post(`/academic-years/${id}/make-current`));
/** Copy every section (and still-active class teacher) into a year with none (PRD 12 Y6). */
export const copyYearSections = (yearId: string, fromYearId: string) =>
  call<{ copied: number; class_teachers: number; academic_year_id: string }>(
    apiClient.post(`/academic-years/${yearId}/copy-sections`, {
      from_academic_year_id: fromYearId,
    })
  );

// ---------------------------------------------------------------- year end (PRD 12)

export type YearEndOutcome =
  | "promote"
  | "promote_conditional"
  | "repeat"
  | "graduate"
  | "transfer"
  | "withdraw";

export type YearEndOverview = {
  year: Pick<ApiAcademicYear, "id" | "name" | "status" | "is_current">;
  /** The year students go into (next by start date); null until it exists. */
  target:
    | (Pick<ApiAcademicYear, "id" | "name" | "status" | "is_current"> & {
        roll_method: RollMethod;
        sections: number;
      })
    | null;
  classes: {
    class_level_id: string;
    name: string;
    sort_order: number;
    uses_sections: boolean;
    default_outcome: "promote" | "graduate";
    next_class_level_id: string | null;
    next_class_name: string | null;
    total: number;
    undecided: number;
    sections: {
      id: string;
      name: string;
      total: number;
      undecided: number;
      /** Decided placements by outcome (promoted, repeated, graduated, transferred…). */
      counts: Record<string, number>;
    }[];
  }[];
  undecided: number;
};

export type YearEndRow = {
  enrollment_id: string;
  student_id: string;
  name: string;
  admission_number: string | null;
  roll_number: number | null;
  group_name: string | null;
  status: EnrollmentStatus;
  outcome: EnrollmentOutcome | null;
  decided: boolean;
  result: {
    outcome: "pass" | "fail" | "pending" | "rated";
    gpa: string | null;
    letter: string | null;
    failed_subjects: number;
    percent: number | null;
    /** Marks over every subject the student takes in the exam. */
    total_obtained: number | string;
    total_full: number | string;
  } | null;
  merit_position: number | null;
  reasons?: { code: string; [key: string]: string | number }[];
  class_teacher_recommendation?: string | null;
  condition_text?: string | null;
  /** Who decided, when and why; null when undecided or decided before 15 Dec 2026. */
  decision?: { decided_at: string; decided_by: string | null; note: string | null } | null;
  /** Re-admission already submitted on this placement (may precede the decision). */
  readmission: { application_number: string; status: string } | null;
  suggested: {
    outcome: YearEndOutcome;
    class_section_id: string | null;
    roll_number: number | null;
    condition_text?: string | null;
  } | null;
};

export type YearEndSection = {
  year_id: string;
  section: { id: string; name: string; class_level_id: string; class_name: string };
  /** The exam rolls and defaults come from (latest published annual exam). */
  exam: { id: string; name: string } | null;
  final_result?: { id: string; source: "final" | "annual" } | null;
  graduates: boolean;
  next_class_level_id: string | null;
  target_year: { id: string; name: string; roll_method: RollMethod } | null;
  target_sections: { id: string; name: string; class_level_id: string; label: string }[];
  items: YearEndRow[];
};

export type YearEndItem = {
  enrollment_id: string;
  outcome: YearEndOutcome;
  class_section_id?: string | null;
  roll_number?: number | null;
  /** Why; required against the result and for a condition (see `needsReason`). */
  note?: string | null;
  condition_text?: string | null;
};

export const getYearEnd = (yearId: string) =>
  call<YearEndOverview>(
    apiClient.get("/students/year-end", { params: { academic_year_id: yearId } })
  );
export const getYearEndSection = (yearId: string, sectionId: string) =>
  call<YearEndSection>(
    apiClient.get(`/students/year-end/sections/${sectionId}`, {
      params: { academic_year_id: yearId },
    })
  );
export const applyYearEnd = ({
  yearId,
  ...body
}: {
  yearId: string;
  items: YearEndItem[];
  idempotency_key: string;
}) =>
  call<{ applied: number; by_outcome: Record<string, number>; undecided: number }>(
    apiClient.post("/students/year-end", body, {
      params: { academic_year_id: yearId },
    })
  );

export const listDepartments = () => all<ApiDepartment>("/departments");
export const createDepartment = (body: DepartmentBody) =>
  call<ApiDepartment>(apiClient.post("/departments", body));
export const updateDepartment = (id: string, body: Partial<DepartmentBody>) =>
  call<ApiDepartment>(apiClient.patch(`/departments/${id}`, body));
export const deleteDepartment = (id: string) =>
  call<void>(apiClient.delete(`/departments/${id}`));

export const listClassLevels = () => all<ApiClassLevel>("/class-levels");
export const createClassLevel = (body: ClassLevelBody) =>
  call<ApiClassLevel>(apiClient.post("/class-levels", body));
export const updateClassLevel = (id: string, body: Partial<ClassLevelBody>) =>
  call<ApiClassLevel>(apiClient.patch(`/class-levels/${id}`, body));
export const listClassLevelSubjects = (classLevelId: string) =>
  call<{ class_level_id: string; items: ApiSectionSubject[] }>(
    apiClient.get(`/class-levels/${classLevelId}/subjects`)
  );
export const replaceClassLevelSubjects = (
  classLevelId: string,
  subjects: { subject_id: string; is_required: boolean }[]
) =>
  call<{ class_level_id: string; items: ApiSectionSubject[]; synced_section_count: number }>(
    apiClient.put(`/class-levels/${classLevelId}/subjects`, { subjects })
  );
// ---------------------------------------------------------------- subject plans
// docs/prd/dashboard/11-subject-plans.md: each class has a plan; each student a list.

export type ResultScheme = "gpa" | "letter" | "descriptive";
export type PlanRole = "compulsory" | "group" | "choice";
export type SlotKind = "religion" | "fourth" | "elective";
export type Religion =
  | "islam"
  | "hinduism"
  | "buddhism"
  | "christianity"
  | "other";

export type ApiPlanSlot = {
  id: string;
  name: string;
  kind: SlotKind;
  min_picks: number;
  max_picks: number;
  group: string | null;
};

export type ApiPlanSubject = {
  subject_id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  full_marks: number | null;
  role: PlanRole;
  groups: string[];
  slot_id: string | null;
  religion: Religion | null;
  in_gpa: boolean;
  pair_key: string | null;
  is_required: boolean;
};

export type ApiSubjectPlan = {
  class_level_id: string;
  result_scheme: ResultScheme;
  /** The class's groups, else its department's. */
  groups: string[];
  own_groups: string[];
  slots: ApiPlanSlot[];
  subjects: ApiPlanSubject[];
};

export type SubjectPlanBody = {
  result_scheme: ResultScheme;
  groups: string[];
  /** `key` is the slot id for existing slots, any label for new ones. */
  slots: (Omit<ApiPlanSlot, "id"> & { key: string })[];
  subjects: {
    subject_id: string;
    role: PlanRole;
    groups: string[];
    slot_key: string | null;
    religion: Religion | null;
    in_gpa: boolean;
    pair_key: string | null;
  }[];
};

export const getSubjectPlan = (classLevelId: string) =>
  call<ApiSubjectPlan>(apiClient.get(`/class-levels/${classLevelId}/subject-plan`));
export const replaceSubjectPlan = (classLevelId: string, body: SubjectPlanBody) =>
  call<ApiSubjectPlan & { synced_section_count: number; resolved_enrollments: number }>(
    apiClient.put(`/class-levels/${classLevelId}/subject-plan`, body)
  );

export type ApiStudentSlot = ApiPlanSlot & {
  options: {
    subject_id: string;
    code: string;
    name_en: string;
    name_bn: string | null;
    religion: Religion | null;
    pair_key: string | null;
  }[];
  picked: string[];
};

export type ApiStudentSubject = {
  subject_id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  slot_id: string | null;
  is_fourth: boolean;
  source: "plan" | "admission" | "office" | "promotion";
  role: PlanRole | null;
  in_gpa: boolean;
  pair_key: string | null;
};

export type ApiStudentSubjects = {
  student_id: string;
  enrollment_id: string;
  academic_year_id: string;
  class_level_id: string;
  status: EnrollmentStatus;
  group_name: string | null;
  religion: Religion | null;
  groups: string[];
  result_scheme: ResultScheme;
  complete: boolean;
  /** "Group" and/or the names of choices still to make. */
  missing: string[];
  slots: ApiStudentSlot[];
  subjects: ApiStudentSubject[];
};

export type StudentSubjectsBody = {
  group_name?: string | null;
  religion?: Religion | null;
  /** Slot id → chosen subject ids; slots left out keep their picks. */
  picks?: Record<string, string[]>;
};

export const getStudentSubjects = (studentId: string, enrollmentId?: string) =>
  call<ApiStudentSubjects>(
    apiClient.get(`/students/${studentId}/subjects`, {
      params: { enrollment_id: enrollmentId },
    })
  );
export const setStudentSubjects = (
  studentId: string,
  enrollmentId: string,
  body: StudentSubjectsBody
) =>
  call<ApiStudentSubjects>(
    apiClient.put(`/students/${studentId}/enrollments/${enrollmentId}/subjects`, body)
  );
export const bulkSetStudentSubjects = (
  body: StudentSubjectsBody & {
    enrollment_ids: string[];
    set_group?: boolean;
    set_religion?: boolean;
  }
) =>
  call<{ updated: number; incomplete: number }>(
    apiClient.put("/students/subjects/bulk", body)
  );

export const replaceSubjectClassLevels = (subjectId: string, classLevelIds: string[]) =>
  call<{ subject_id: string; class_level_ids: string[]; synced_section_count: number }>(
    apiClient.put(`/subjects/${subjectId}/class-levels`, { class_level_ids: classLevelIds })
  );

export const listSections = (academicYearId?: string) =>
  all<ApiSection>("/class-sections", { academic_year_id: academicYearId });
export const createSection = (body: Omit<ApiSection, "id" | "student_count">) =>
  call<ApiSection>(apiClient.post("/class-sections", body));
export const renameSection = (id: string, name: string) =>
  call<ApiSection>(apiClient.patch(`/class-sections/${id}`, { name }));
export const deleteSection = (id: string) =>
  call<void>(apiClient.delete(`/class-sections/${id}`));
/** Class teacher from a date (history is kept); today or earlier applies now. */
export const setClassTeacher = (
  sectionId: string,
  teacherProfileId: string | null,
  effectiveFrom: string
) =>
  call<{
    class_section_id: string;
    effective_from: string | null;
    teacher: ApiTeacher | null;
  }>(
    apiClient.put(`/class-sections/${sectionId}/class-teacher`, {
      teacher_profile_id: teacherProfileId,
      effective_from: effectiveFrom,
    })
  );
export const listSectionSubjects = (sectionId: string) =>
  call<{ items: ApiSectionSubject[] }>(
    apiClient.get(`/class-sections/${sectionId}/subjects`)
  );
export const replaceSectionSubjects = (
  sectionId: string,
  subjects: { subject_id: string; is_required: boolean }[]
) =>
  call<{ items: ApiSectionSubject[] }>(
    apiClient.put(`/class-sections/${sectionId}/subjects`, { subjects })
  );

export const listInstituteSubjects = () =>
  call<ListPage<ApiInstituteSubject> & { coverage: SubjectCoverage }>(
    apiClient.get("/subjects")
  );
export const listSubjectDirectory = () =>
  all<ApiDirectorySubject>("/subjects/directory");
export const enableSubject = (subjectId: string) =>
  call<{ subject_id: string; enabled: boolean }>(
    apiClient.post("/subjects", { subject_id: subjectId })
  );
export type CustomSubjectBody = {
  code: string;
  name: string;
  name_bn: string | null;
  level: "pre-primary" | "primary" | "secondary" | "higher-secondary";
  curriculum: "nctb" | "madrasah" | "english_medium";
  full_marks: number;
  pass_mark: number;
};
export const createCustomSubject = (body: CustomSubjectBody) =>
  call<ApiDirectorySubject>(apiClient.post("/subjects/custom", body));
export const updateCustomSubject = (subjectId: string, body: Partial<CustomSubjectBody>) =>
  call<ApiDirectorySubject>(apiClient.patch(`/subjects/custom/${subjectId}`, body));

/** Board registration CSV of a class (PRD 11 §4.5); the browser downloads it. */
export const boardRegistrationUrl = (classLevelId: string, academicYearId?: string) =>
  `/api/v1/students/board-registration.csv?${new URLSearchParams({
    class_level_id: classLevelId,
    ...(academicYearId ? { academic_year_id: academicYearId } : {}),
  })}`;

export const setPassMarkLabel = (subjectId: string, label: string | null) =>
  call<{ subject_id: string; pass_mark_label: string | null }>(
    apiClient.patch(`/subjects/${subjectId}`, { pass_mark_label: label })
  );
export const removeSubject = (subjectId: string) =>
  call<void>(apiClient.delete(`/subjects/${subjectId}`));

// ---------------------------------------------------------------- students

export type EnrollmentStatus =
  | "enrolled"
  | "completed"
  | "withdrawn"
  | "transferred";
/** Year-end decision on a completed placement (PRD 12 §4.1). */
export type EnrollmentOutcome =
  | "promoted"
  | "promoted_conditional"
  | "repeated"
  | "graduated";
/**
 * List filter, relative to the current year (PRD 12 §4.2): `enrolled` placed this
 * year, `upcoming` placed only in a later year, `pending` still placed in an earlier
 * year, `awaiting` decided but not placed yet, `alumni` graduated.
 */
export type StudentStatusFilter =
  /** Placed in `academic_year_id` (else the current year), enrolled or decided at year end. */
  | "session"
  | EnrollmentStatus
  | "alumni"
  | "upcoming"
  | "pending"
  | "awaiting";

export type ApiStudent = {
  id: string;
  admission_number: string | null;
  given_name: string;
  middle_name: string | null;
  family_name: string | null;
  given_name_bn: string | null;
  family_name_bn: string | null;
  date_of_birth: string | null;
  gender: "male" | "female" | "other" | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  photo_file_id: string | null;
  account_membership_id: string | null;
  admitted_on: string | null;
  birth_registration_number: string | null;
  blood_group: string | null;
  religion: Religion | null;
};

export type ApiEnrollment = {
  id: string;
  student_id: string;
  academic_year_id: string;
  class_section_id: string;
  roll_number: number | null;
  group_name: string | null;
  status: EnrollmentStatus;
  enrolled_on: string | null;
  ended_on: string | null;
  outcome?: EnrollmentOutcome | null;
  next_class_level_id?: string | null;
  /** Year-end decision trail; null for decisions made before it was recorded (2026-12-15). */
  decision?: EnrollmentDecision | null;
};

export type EnrollmentDecision = {
  decided_at: string | null;
  decided_by: { membership_id: string; name: string; role: string } | null;
  /** Why: required when the decision goes against the result, or the condition. */
  note: string | null;
  /** What the result said at decision time. */
  basis: {
    exam_id: string | null;
    exam_name: string | null;
    result: string | null;
    failed_subjects: number | null;
    gpa: string | null;
    percent: number | null;
    suggested: YearEndOutcome;
    decision: YearEndOutcome;
  } | null;
};

/** Roster row. Guardian contacts are left out of lists by design. */
export type ApiStudentRow = {
  student: ApiStudent;
  /** Current placement, else the latest one (transferred and alumni keep their class). */
  enrollment: ApiEnrollment | null;
  photo_url: string | null;
  /** The current placement misses its group or a subject choice (PRD 11). */
  subjects_incomplete: boolean;
};

/** Contact rows have name/phone; login links only carry the membership id. */
export type ApiGuardian = {
  id: string;
  name?: string;
  relation?: string;
  phone?: string;
  email?: string | null;
  login_membership_id: string | null;
};

export type ApiStudentDetail = {
  student: ApiStudent;
  photo_url: string | null;
  enrollments: ApiEnrollment[];
  guardians: ApiGuardian[];
};

export type NumberGuidance = {
  recent_admission_numbers: string[];
  /** Next number after the most recent admission number, skipping used ones. */
  suggested_admission_number: string | null;
  recent_roll_numbers: number[];
  suggested_roll_number: number | null;
};

export type PromotionPlacement = {
  student_id: string;
  class_section_id: string;
  roll_number: number | null;
  /** Leave out to keep last year's group. */
  group_name?: string | null;
};
export type PromotionBatchBody = {
  from_academic_year_id: string;
  to_academic_year_id: string;
  placements: PromotionPlacement[];
  idempotency_key?: string;
};
export type PromotionPreview = {
  valid: boolean;
  errors: string[];
  rows: {
    student_id: string;
    errors: string[];
    /** The new class's group (kept from last year unless changed). */
    group_name?: string | null;
    groups?: string[];
    /** Choices still to make after last year's are carried over. */
    missing?: string[];
  }[];
  valid_rows: number;
  subjects_incomplete?: number;
};
export type PromotionResult = {
  promoted: number;
  student_ids: string[];
  from_academic_year_id: string;
  to_academic_year_id: string;
};

export type ApiStudentDocument = {
  file_id: string;
  label: string | null;
  added_at: string;
  name: string;
  content_type: string;
  size_bytes: number;
  url: string;
};

export type ApiStudentNote = {
  created_at: string;
  author_membership_id: string | null;
  body: string;
  /** Shared with the student's guardians (family child view). */
  visible_to_guardians: boolean;
};

export type ApiResultRow = {
  exam_id: string;
  exam_name: string;
  exam_type: "annual" | "half_yearly" | "term" | "test" | "model_test" | null;
  exam_starts_on: string | null;
  academic_year_id: string;
  /** When this paper's class was published (results publish per class). */
  published_at: string | null;
  class_section_id: string;
  class_section_name: string;
  subject_id: string;
  subject_code: string;
  subject_name: string;
  marks_obtained: number | null;
  full_marks: number;
  pass_mark: number;
  entry_status: "entered" | "absent" | "exempt" | "pending";
  outcome: "pass" | "fail" | "absent" | "exempt" | "pending";
  grade: string | null;
  grade_point: number | null;
};

export type StudentListParams = {
  /** `roll`: class, section, then roll (the API default). */
  sort_by?: "roll" | "name" | "student_id";
  sort_order?: "asc" | "desc";
  q?: string;
  academic_year_id?: string;
  class_section_id?: string;
  class_level_id?: string;
  group?: string;
  status?: StudentStatusFilter;
  page?: number;
  page_size?: number;
};

export type StudentIdentity = {
  admission_number?: string | null;
  given_name: string;
  family_name: string | null;
  given_name_bn: string | null;
  family_name_bn: string | null;
  date_of_birth: string | null;
  gender: "male" | "female" | "other" | null;
  birth_registration_number: string | null;
  blood_group: string | null;
  religion?: Religion | null;
  photo_file_id?: string | null;
};

export type StudentCreateBody = StudentIdentity & {
  admitted_on?: string;
  enrollment?: {
    academic_year_id: string;
    class_section_id: string;
    roll_number: number | null;
    group_name: string | null;
  };
  guardian?: {
    name: string;
    relation: string;
    phone: string;
    email: string | null;
  };
  create_account: boolean;
  account_email: string | null;
};

export type StudentCounts = Record<
  | "session"
  | "enrolled"
  | "upcoming"
  | "pending"
  | "awaiting"
  | "alumni"
  | "transferred"
  | "withdrawn",
  number
>;

/** `counts` covers the status tabs under the same search and placement filters. */
export const listStudents = (params: StudentListParams) =>
  call<
    ListPage<ApiStudentRow> & {
      counts: StudentCounts;
      /** Genders of the matching students (all pages). */
      genders: Record<"male" | "female" | "other", number>;
    }
  >(apiClient.get("/students", { params }));
export const getNumberGuidance = (classSectionId?: string) =>
  call<NumberGuidance>(apiClient.get("/students/number-guidance", {
    params: { class_section_id: classSectionId },
  }));
/** Close a placement (transfer out, withdraw, graduate) or reopen it. */
export const setEnrollmentStatus = (
  studentId: string,
  enrollmentId: string,
  body: { status: EnrollmentStatus; ended_on?: string | null }
) =>
  call<ApiEnrollment>(
    apiClient.patch(`/students/${studentId}/enrollments/${enrollmentId}`, body)
  );
export const setEnrollmentRoll = (
  studentId: string,
  enrollmentId: string,
  rollNumber: number | null
) =>
  call<ApiEnrollment>(
    apiClient.patch(`/students/${studentId}/enrollments/${enrollmentId}/roll-number`, {
      roll_number: rollNumber,
    })
  );
export const getStudent = (id: string) =>
  call<ApiStudentDetail>(apiClient.get(`/students/${id}`));
export const createStudent = (body: StudentCreateBody) =>
  call<{ student: ApiStudent; account: ApiUser | null }>(
    apiClient.post("/students", body)
  );
export const updateStudent = (id: string, body: Partial<StudentIdentity>) =>
  call<ApiStudent>(apiClient.patch(`/students/${id}`, body));
export const listStudentResults = (id: string) =>
  call<{ items: ApiResultRow[] }>(apiClient.get(`/students/${id}/results`));
export const listStudentNotes = (id: string) =>
  call<{ items: ApiStudentNote[] }>(apiClient.get(`/students/${id}/notes`));
export const createStudentNote = (
  id: string,
  body: string,
  visibleToGuardians = false
) =>
  call<ApiStudentNote>(
    apiClient.post(`/students/${id}/notes`, {
      body,
      visible_to_guardians: visibleToGuardians,
    })
  );
export const listStudentDocuments = (id: string) =>
  call<{ items: ApiStudentDocument[] }>(apiClient.get(`/students/${id}/documents`));
export const attachStudentDocument = (id: string, fileId: string, label: string) =>
  call<ApiStudentDocument>(apiClient.post(`/students/${id}/documents`, { file_id: fileId, label }));
export const previewStudentPromotions = (body: PromotionBatchBody) =>
  call<PromotionPreview>(apiClient.post("/students/promotions/preview", body));
export const applyStudentPromotions = (body: PromotionBatchBody & { idempotency_key: string }) =>
  call<PromotionResult>(apiClient.post("/students/promotions", body));

export type ApiFile = { id: string; name: string; url: string };

/** Student photo or document upload; attach the returned id to the record. */
export function uploadStudentFile(
  file: File,
  purpose: "student_photo" | "student_document"
) {
  const body = new FormData();
  body.append("file", file);
  body.append("purpose", purpose);
  return call<ApiFile>(
    apiClient.post("/files", body, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
}

/** One account by membership id, e.g. a student's login (`/users/{id}`). */
export const getAccount = (membershipId: string) =>
  call<ApiUser>(apiClient.get(`/users/${membershipId}`));

// ---------------------------------------------------------------- teachers

export type TeacherStatus = "active" | "leave" | "former";

/** Teacher employee profile; `account` is the optional login. */
export type ApiTeacher = {
  id: string;
  employee_number: string;
  name: string;
  name_bn: string | null;
  gender: "male" | "female" | "other" | null;
  national_id: string | null;
  phone: string | null;
  email: string | null;
  designation: string | null;
  qualification: string | null;
  specialization: string | null;
  joined_on: string | null;
  employment_status: TeacherStatus;
  department_ids: string[];
  account: {
    membership_id: string;
    /** "admin" when an admin who also teaches is linked (owner decision 2026-12-12). */
    role?: "admin" | "teacher" | null;
    status: "invited" | "active" | "disabled" | null;
    email: string | null;
    last_login_at: string | null;
  } | null;
};

export type ApiTeacherAssignment = {
  class_section_id: string;
  class_section_name: string;
  academic_year_id: string;
  class_level_id: string;
  subject_id: string;
  subject_code: string;
  subject_name: string;
};

export type TeachingClass = {
  section_id: string;
  class_name: string;
  section_name: string;
  department_name: string | null;
  student_count: number;
  is_class_teacher: boolean;
  subjects: { id: string; code: string; name: string }[];
};

export type TeachingOverview = {
  year: { id: string; name: string } | null;
  classes: TeachingClass[];
  departments: {
    id: string;
    name: string;
    teachers: {
      id: string;
      name: string;
      designation: string | null;
      employment_status: TeacherStatus;
      classes: TeachingClass[];
    }[];
  }[];
};

export const getTeachingOverview = () =>
  call<TeachingOverview>(apiClient.get("/me/teaching-overview"));

export type ApiServiceRecord = {
  id: string;
  designation: string;
  department_id: string | null;
  effective_from: string;
  effective_to: string | null;
  note: string | null;
};

export type ApiTeacherDocument = {
  file_id: string;
  title: string;
  detail: string | null;
  name: string;
  url: string;
  added_at: string;
};

export type ApiLeavePeriod = {
  id: string;
  starts_on: string;
  ends_on: string | null;
  reason: string | null;
};

export type ApiTeacherLeave = {
  /** Days on leave in the current academic year (calendar year when none is set). */
  days_this_year: number;
  period: { starts_on: string; ends_on: string };
  items: ApiLeavePeriod[];
};

export type ApiTeacherDetail = {
  teacher: ApiTeacher;
  assignments: ApiTeacherAssignment[];
  service_records: ApiServiceRecord[];
  documents: ApiTeacherDocument[];
  leave: ApiTeacherLeave;
};

/** List rows add workload (current year) and open marks-entry progress. */
export type ApiTeacherRow = ApiTeacher & {
  assignment_count: number;
  subject_count: number;
  /** Null when no exam is open for this teacher, or the viewer can't read marks. */
  marks_entry: { entered: number; total: number; percent: number } | null;
};

export type ApiTeacherPage = ListPage<ApiTeacherRow> & {
  /** Per status, under the search, department and designation filters. */
  counts: Record<TeacherStatus, number>;
  designations: string[];
};

export type ApiClassTeacherDuty = {
  class_section_id: string;
  class_section_name: string;
  class_level_id: string;
  class_level_name: string;
  academic_year_id: string;
  academic_year_name: string;
  effective_from: string;
  effective_to: string | null;
  current: boolean;
  student_count: number;
  /** Marks at or above the pass mark in published exams; null with none. */
  pass_rate: number | null;
};

export type ApiExamPassRate = {
  exam_id: string;
  exam_name: string;
  academic_year_id: string;
  published_at: string | null;
  entered: number;
  passed: number;
  pass_rate: number | null;
  subjects: {
    class_section_id: string;
    subject_id: string;
    subject_code: string;
    subject_name: string;
    entered: number;
    passed: number;
    pass_rate: number | null;
  }[];
};

export type TeacherLoginRow = LoginRow & {
  /** Audit-log actions recorded under the session. */
  activity: { total: number; actions: { action: string; count: number }[] };
};

export type ApiResultsEntryRow = {
  exam_id: string;
  exam_name: string;
  class_section_id: string;
  subject_id: string;
  total: number;
  entered: number;
  pending: number;
  deadline: string | null;
};

export type TeacherListParams = {
  sort_by?: "name" | "designation";
  sort_order?: "asc" | "desc";
  q?: string;
  department_id?: string;
  class_section_id?: string;
  designation?: string;
  status?: TeacherStatus;
  page?: number;
  page_size?: number;
};

export type TeacherCreateBody = {
  employee_number: string;
  name: string;
  name_bn: string | null;
  gender: "male" | "female" | "other" | null;
  national_id: string | null;
  designation: string | null;
  joined_on: string | null;
  department_ids: string[];
  create_login: boolean;
  email: string | null;
  phone: string | null;
  send_link: boolean;
};

export type TeacherPatchBody = Partial<
  Pick<
    ApiTeacher,
    | "name"
    | "name_bn"
    | "gender"
    | "national_id"
    | "designation"
    | "joined_on"
    | "email"
    | "phone"
    | "employment_status"
    | "department_ids"
  >
> & { leave_starts_on?: string; leave_reason?: string | null };

export const listTeachers = (params: TeacherListParams) =>
  call<ApiTeacherPage>(apiClient.get("/teachers", { params }));
export const exportTeachers = (
  params: Omit<TeacherListParams, "page" | "page_size" | "class_section_id">
) => downloadCsv("/teachers/export", params, "teachers.csv");
export const getClassTeacherHistory = (id: string) =>
  call<{ items: ApiClassTeacherDuty[] }>(
    apiClient.get(`/teachers/${id}/class-teacher-history`)
  );
export const getTeacherPassRates = (id: string) =>
  call<{ items: ApiExamPassRate[] }>(
    apiClient.get(`/teachers/${id}/pass-rates`)
  );
export const getTeacher = (id: string) =>
  call<ApiTeacherDetail>(apiClient.get(`/teachers/${id}`));
export const createTeacher = (body: TeacherCreateBody) =>
  call<{ teacher: { id: string; name: string }; account: ApiUser | null }>(
    apiClient.post("/teachers", body)
  );
export const updateTeacher = (id: string, body: TeacherPatchBody) =>
  call<ApiTeacher>(apiClient.patch(`/teachers/${id}`, body));
export const listTeacherAssignments = (id: string) =>
  call<{ items: ApiTeacherAssignment[] }>(
    apiClient.get(`/teachers/${id}/assignments`)
  );
export const replaceTeacherAssignments = (
  id: string,
  assignments: { class_section_id: string; subject_id: string }[]
) =>
  call<{ items: ApiTeacherAssignment[] }>(
    apiClient.put(`/teachers/${id}/assignments`, { assignments })
  );
export const getTeacherResultsEntry = (id: string) =>
  call<{ teacher_profile_id: string; items: ApiResultsEntryRow[] }>(
    apiClient.get(`/teachers/${id}/results-entry`)
  );
export const attachTeacherDocument = (
  id: string,
  body: { file_id: string; title: string; detail?: string | null }
) =>
  call<{ file_id: string }>(apiClient.post(`/teachers/${id}/documents`, body));
/** Link an admin's login to this teacher profile (null unlinks): a principal who teaches. */
export const linkTeacherAdmin = (id: string, membershipId: string | null) =>
  call<unknown>(apiClient.put(`/teachers/${id}/admin-link`, { membership_id: membershipId }));
export const createTeacherAccount = (id: string, email: string) =>
  call<{ teacher_profile_id: string; account: ApiUser }>(
    apiClient.post(`/teachers/${id}/account`, { email, send_link: true })
  );

/** The signed-in teacher's own profile (sprint-scope.md §D): overview data only;
 * `service_records` holds just the current designation. 404 without a teacher record. */
export const getMyTeacherProfile = () =>
  call<ApiTeacherDetail>(apiClient.get("/me/teacher-profile"));

/** A teacher adds a document to their own record (upload + attach in one step). */
export function uploadMyTeacherDocument(file: File, title?: string) {
  const body = new FormData();
  body.append("file", file);
  if (title) body.append("title", title);
  return call<{ file_id: string; title: string; detail: string }>(
    apiClient.post("/me/teacher-profile/documents", body, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
}

/** Institute document upload (teacher documents, notices, …): `POST /files/school`. */
export function uploadSchoolFile(file: File) {
  const body = new FormData();
  body.append("file", file);
  return call<ApiFile>(
    apiClient.post("/files/school", body, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
}

// ---------------------------------------------------------------- dashboard

export type ApiDashboardSummary = {
  recent_activity: { at: string; action: string; entity_type: string | null; meta?: Record<string, unknown> | null }[];
  as_of: string;
  students: { total: number; admitted_this_year: number };
  teachers: { total: number; seat_limit: number | null };
  admission_applications: { new: number; waiting_review: number };
  notices_expiring: number;
  marks_entry: {
    exam_id: string;
    exam_name: string;
    completion_percent: number;
    pending_subjects: number;
    pending_teachers: number;
  } | null;
};

/** Admin read model (`reports:read`). Only the fields the UI reads are typed. */
export const getDashboardSummary = () =>
  call<ApiDashboardSummary>(apiClient.get("/dashboard/summary"));

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 3600_000).toISOString();

/** Sign-in sessions of the teacher's login, with what each session did. */
export const getTeacherLoginHistory = (id: string, days: number) =>
  call<{ items: TeacherLoginRow[] }>(
    apiClient.get(`/teachers/${id}/login-history`, {
      params: { from: daysAgo(days) },
    })
  ).then((data) => data.items);

export const exportTeacherLoginHistory = (id: string, days: number) =>
  downloadCsv(
    `/teachers/${id}/login-history/export`,
    { from: daysAgo(days) },
    "login-history.csv"
  );
