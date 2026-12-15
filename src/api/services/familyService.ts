// Family homes (spec family-dashboard): one read per role, `GET /portal/home`.
// Content comes as `name` + `name_bn`; the client picks (i18n). Module
// blocks are null while their module doesn't exist (`modules.*` false).
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type FamilyModules = {
  attendance: boolean;
  gate: boolean;
  fees: boolean;
  homework: boolean;
};

export type Trend = "up" | "down" | "same";

/** Who a child is: shared by the cards and the child view. */
export type FamilyIdentity = {
  id: string;
  name: string;
  name_bn: string | null;
  class: string | null;
  class_bn: string | null;
  section: string | null;
  roll: number | null;
  photo_url: string | null;
  color_index?: number;
};

export type FamilyChildCard = {
  id: string;
  name: string;
  name_bn: string | null;
  class: string | null;
  class_bn: string | null;
  section: string | null;
  roll: number | null;
  photo_url: string | null;
  /** Stable per guardian: the child's colour on cards and in the switcher. */
  color_index: number;
  today: {
    next_class: {
      subject: string;
      subject_bn: string | null;
      starts_at: string;
      ends_at: string;
    } | null;
    attendance: { status: string; marked_at: string } | null;
    gate: { entered_at: string | null; exited_at: string | null } | null;
  };
  attention: {
    /** Only within 7 days. */
    next_exam: {
      name: string;
      name_bn: string | null;
      starts_on: string;
      days_left: number;
    } | null;
    /** Notices published in the last 7 days. */
    new_notices: number;
    fees_due: { amount: number; due_on: string } | null;
  };
  /** Published results only. */
  latest_result: {
    exam_id: string;
    exam_name: string;
    exam_name_bn: string | null;
    gpa: number | string | null;
    grade: string | null;
    outcome: "pass" | "fail" | "pending";
    trend: Trend | null;
  } | null;
  next_event: {
    title: string;
    title_bn: string | null;
    date: string;
    kind: "holiday" | "event" | "exam";
  } | null;
  milestones_today: number;
};

export type GuardianHome = {
  role: "guardian";
  modules: FamilyModules;
  children: FamilyChildCard[];
};

export type Period = {
  subject: string;
  subject_bn: string | null;
  period_label: string;
  starts_at: string;
  ends_at: string;
};

export type Progress = {
  /** Oldest → newest. */
  exams: {
    exam_id: string;
    name: string;
    name_bn: string | null;
    date: string | null;
    gpa: number | string | null;
    percentage: number | null;
  }[];
  subjects: {
    subject_id: string;
    name: string;
    name_bn: string | null;
    series: { exam_id: string; percentage: number }[];
    /** Latest minus the subject's own average, in percentage points; null
     * with one data point or when not in the latest exam. */
    vs_own_average: number | null;
  }[];
  strongest: string | null;
  /** Shown as "Focus". */
  weakest: string | null;
  attendance: null;
  homework: null;
};

type MilestoneBase = {
  exam_id: string;
  exam_name: string;
  published_at: string | null;
  /** Published in the last 7 days: Pip may appear. */
  today: boolean;
};

export type Milestone = MilestoneBase &
  (
    | { kind: "improved_subjects"; n: number }
    | {
        kind: "personal_best";
        subject_id: string;
        subject: string;
        subject_bn: string | null;
      }
    | { kind: "gpa_up"; from: number | string; to: number | string }
    | { kind: "all_passed" }
  );

/** The student shape: a student's own home, or one child for a guardian. */
export type StudentOverview = {
  role: "student";
  modules: FamilyModules;
  /** `color_index` for guardians only. */
  me: FamilyIdentity;
  today: {
    school_day: boolean;
    current: Period | null;
    /** 1-based position of `current` among today's classes. */
    current_index: number | null;
    total: number;
    next: Period | null;
    periods_left: number;
    day_done: boolean;
    /** After the last class, or on a day without classes. */
    next_day: { date: string; first: Period } | null;
    attendance: { status: string; marked_at: string } | null;
  };
  upcoming: {
    title: string;
    title_bn: string | null;
    date: string;
    kind: "holiday" | "event" | "exam";
    days_left: number;
  } | null;
  /** Own results only, never compared with other students. Null before
   * anything is published. */
  progress: Progress | null;
  /** Empty for guardians when the school turns `guardian_milestones` off. */
  milestones: Milestone[];
  /** The latest 3. */
  notices: {
    id: string;
    title: string;
    title_bn: string | null;
    published_on: string;
  }[];
  /** Guardians only: notes the school shares with guardians. */
  teacher_notes?: { body: string; created_at: string }[];
};

export type FamilyHome = GuardianHome | StudentOverview;

export const getFamilyHome = () =>
  call<FamilyHome>(apiClient.get("/portal/home"));

export const getStudentOverview = (studentId: string) =>
  call<StudentOverview>(
    apiClient.get(`/portal/students/${studentId}/overview`)
  );
