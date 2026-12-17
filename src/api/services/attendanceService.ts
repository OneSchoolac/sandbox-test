// Student attendance (spec docs/specs/attendance, #45; backend
// `application/services/attendance/`). Later tickets append their own blocks.
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";
import type { SettingsSections } from "./settingsService";

// ---------------------------------------------------------------- rules (#51)

export type RuleMode = "once_a_day" | "chosen_periods" | "every_period";
/** A period number from 1, or "last" (the last class period of that day). */
export type RulePeriod = number | "last";

type RuleFields = {
  starts_on: string | null;
  mode: RuleMode;
  periods: RulePeriod[];
  /** null = the institute's low-attendance setting. */
  low_attendance_percent: number | null;
  fine_absent: number;
  fine_late: number;
  fine_missing_later: number | null;
  free_absences: number;
  free_lates: number;
  monthly_fine_limit: number | null;
};

/** The rule that applies today, and where it comes from. */
export type EffectiveRule = RuleFields & {
  source: "platform" | "institute" | "class";
  version_id: string | null;
};

export type RuleVersion = Omit<RuleFields, "mode"> & {
  id: string;
  class_level_id: string | null;
  /** A class going back to the institute default from `starts_on`. */
  uses_default: boolean;
  /** null when `uses_default`. */
  mode: RuleMode | null;
  starts_on: string;
  created_at: string;
};

/** current = started; planned = not started yet (editable); past = history. */
export type RuleTimeline = {
  current: RuleVersion | null;
  planned: RuleVersion[];
  past: RuleVersion[];
};

export type AttendanceSettings = {
  [F in keyof SettingsSections["attendance"]]: SettingsSections["attendance"][F]["value"];
};

export type AttendanceRules = {
  today: string;
  platform_default: EffectiveRule;
  institute: RuleTimeline & { effective: EffectiveRule };
  classes: ClassRules[];
  settings: AttendanceSettings;
};

/** Body for editing a planned version (its class can't change). */
export type RuleFieldsInput = {
  starts_on: string;
  uses_default?: boolean;
  mode?: RuleMode | null;
  periods?: RulePeriod[];
  low_attendance_percent?: number | null;
  /** Whole taka, 0 or more. */
  fine_absent?: number;
  fine_late?: number;
  fine_missing_later?: number | null;
  free_absences?: number;
  free_lates?: number;
  monthly_fine_limit?: number | null;
};

/** A new version: the institute default, or one class when `class_level_id`. */
export type RuleVersionInput = RuleFieldsInput & {
  class_level_id?: string | null;
};

// ---------------------------------------------------------------- class rules (#52)

/** One class on the rules page: its own versions and the rule that applies today. */
export type ClassRules = RuleTimeline & {
  id: string;
  name: string;
  name_bn: string | null;
  /** `source` "class" = its own rule (and fines); otherwise the default's. */
  effective: EffectiveRule;
  /** Sections with no published routine while the class takes attendance by
   * period (today or from a planned date): once a day until published. */
  fallback_sections: { id: string; name: string; name_bn: string | null }[];
};

/** School side needs `attendance:configure`; the Owner passes an institute id. */
const rulesPath = (instituteId?: string) =>
  instituteId
    ? `/platform/institutes/${instituteId}/attendance/rules`
    : "/attendance/rules";

export const getAttendanceRules = (instituteId?: string) =>
  call<AttendanceRules>(apiClient.get(rulesPath(instituteId)));

export const createRuleVersion = (
  body: RuleVersionInput,
  instituteId?: string,
) => call<AttendanceRules>(apiClient.post(rulesPath(instituteId), body));

/** Edit a version that hasn't started yet (409 `rule_started` otherwise). */
export const updateRuleVersion = (
  versionId: string,
  body: RuleFieldsInput,
  instituteId?: string,
) =>
  call<AttendanceRules>(
    apiClient.put(`${rulesPath(instituteId)}/${versionId}`, body),
  );

/** Delete a version that hasn't started yet. */
export const deleteRuleVersion = (versionId: string, instituteId?: string) =>
  call<AttendanceRules>(
    apiClient.delete(`${rulesPath(instituteId)}/${versionId}`),
  );

// ---------------------------------------------------------------- admin Today (#55)

export type TodaySection = RollCallSection & { class_level_id: string };

export type TodayStudent = {
  student_id: string;
  name: string;
  name_bn: string | null;
  roll_number: number | null;
  section: TodaySection;
};

export type TodaySubject = { id: string; name: string; name_bn: string | null };

export type AttendanceToday = {
  /** The date shown, and the school's today (Dhaka): later dates are refused. */
  date: string;
  today: string;
  /** Daily status of every student enrolled that day; not_taken = no submitted roll call yet. */
  counts: Record<RecordStatus | "not_taken" | "students", number>;
  not_taken: {
    key: string;
    kind: "once_a_day" | "period";
    period_number: number | null;
    last: boolean;
    section: TodaySection;
    subject: TodaySubject | null;
    teacher: { id: string; name: string; name_bn: string | null } | null;
    /** No teacher should take it (no class teacher): only the admin can. */
    admin_only: boolean;
  }[];
  /** Present (or Late) at the first roll call, Absent at a later one. */
  missing_later: (TodayStudent & {
    periods: { period_number: number | null; subject: TodaySubject | null }[];
  })[];
  /** Year to date below the class's level; `percentage` 0–100, one decimal. */
  low_attendance: (TodayStudent & { percentage: number; level: number })[];
  /** A period rule but no published routine: once a day instead. */
  falling_back: TodaySection[];
};

export const getAttendanceToday = (date?: string) =>
  call<AttendanceToday>(
    apiClient.get("/attendance/today", { params: date ? { date } : {} }),
  );

/** Owner console › institute detail (AT-O-17): counts and fine mode only. */
export type AttendanceAdoption = {
  enabled: boolean;
  from: string | null;
  to: string | null;
  expected: number;
  taken: number;
  /** Share of expected roll calls taken; null when none were expected. */
  percent: number | null;
  fine_mode: "off" | "track_only" | "visible";
};

// ---------------------------------------------------------------- roll calls (#53)

export type RecordStatus = "present" | "absent" | "late" | "leave";
/** not_taken; submitted = still correctable; closed = the window has passed. */
export type RollCallStatus = "not_taken" | "submitted" | "closed";

export type RollCallSection = { id: string; label: string; label_bn: string };

export type RollCallItem = {
  /** Names the roll call in URLs: `<date>.<section>[.<routine entry>]`. */
  key: string;
  date: string;
  kind: "once_a_day" | "period";
  /** Counts class periods held that day (breaks don't count). */
  period_number: number | null;
  /** Planned because the rule says "last period" (#54). */
  last: boolean;
  /** The routine entry's subject; null for once a day or an activity (Assembly). */
  subject: { id: string; name: string; name_bn: string | null } | null;
  /** The routine entry's own title (e.g. "Assembly"), if any. */
  title: string | null;
  /** Parallel group inside the section (Biology group). */
  group_label: string | null;
  section: RollCallSection;
  /** Every section on the register: more than one for a combined class (#54). */
  sections: RollCallSection[];
  status: RollCallStatus;
  submitted_at: string | null;
  correctable_until: string | null;
};

export type RollCallsToday = {
  date: string;
  items: RollCallItem[];
  /** Roll calls still to take, and the first of them. */
  pending: number;
  next: RollCallItem | null;
};

export type RegisterStudent = {
  student_id: string;
  enrollment_id: string;
  /** The student's own section (a combined class lists several). */
  section_id: string;
  /** Year-to-date attendance is below the class's level (warning only). */
  low_attendance: boolean;
  /** Absent at an earlier roll call today. */
  missing_earlier: boolean;
  name: string;
  name_bn: string | null;
  roll_number: number | null;
  photo_url: string | null;
  /** null until the roll call is first submitted. */
  status: RecordStatus | null;
  note: string | null;
};

export type RollCall = RollCallItem & {
  late_enabled: boolean;
  counts: Record<RecordStatus, number> | null;
  students: RegisterStudent[];
};

export type RollCallInput = {
  records: { student_id: string; status: RecordStatus; note: string | null }[];
};

export const getMyRollCallsToday = () =>
  call<RollCallsToday>(apiClient.get("/me/attendance/today"));

export const getRollCall = (key: string) =>
  call<RollCall>(
    apiClient.get(`/attendance/roll-calls/${encodeURIComponent(key)}`),
  );

/** Submit (first save) or correct: the full list, every student once. */
export const saveRollCall = (key: string, body: RollCallInput) =>
  call<RollCall>(
    apiClient.put(`/attendance/roll-calls/${encodeURIComponent(key)}`, body),
  );

// ---------------------------------------------------------------- monthly sheet, student summary (#56)

export type AttendanceSection = RollCallSection & {
  class_level_id: string;
  class_name: string;
  class_name_bn: string | null;
};

/** A cell of an attendance day; closed days have no cell. */
export type DayCellStatus =
  | RecordStatus
  | "not_taken"
  | "not_enrolled"
  | "upcoming";

export type DayCell = { status: DayCellStatus; missing_later: boolean };

export type DayCounts = Record<RecordStatus | "not_taken", number>;

export type MonthlySheetStudent = {
  student_id: string;
  name: string;
  name_bn: string | null;
  roll_number: number | null;
  /** By ISO date, attendance days only. */
  cells: Record<string, DayCell>;
  counts: DayCounts;
  /** null when no day counts yet. */
  percentage: number | null;
};

export type MonthlySheet = {
  /** "YYYY-MM". */
  month: string;
  today: string;
  section: AttendanceSection;
  days: { date: string; attendance_day: boolean }[];
  students: MonthlySheetStudent[];
};

export type SectionDay = {
  date: string;
  section: AttendanceSection;
  roll_calls: RollCallItem[];
  students: {
    student_id: string;
    name: string;
    name_bn: string | null;
    roll_number: number | null;
    /** Roll call key → the student's status there (null = not taken). */
    marks: Record<string, RecordStatus | null>;
    day: { status: RecordStatus; missing_later: boolean } | null;
  }[];
};

export type StudentAttendance = {
  student: { id: string; name: string; name_bn: string | null };
  month: string;
  today: string;
  section: AttendanceSection | null;
  /** Every date of the month; attendance days carry a cell. */
  days: ({ date: string; attendance_day: boolean } & Partial<DayCell>)[];
  counts: DayCounts;
  month_percentage: number | null;
  year: { name: string; starts_on: string } | null;
  year_percentage: number | null;
};

export const getAttendanceSections = () =>
  call<{ items: AttendanceSection[] }>(apiClient.get("/attendance/sections"));

export const getMonthlySheet = (sectionId: string, month: string) =>
  call<MonthlySheet>(
    apiClient.get("/attendance/monthly", {
      params: { section_id: sectionId, month },
    }),
  );

export const getSectionDay = (sectionId: string, date: string) =>
  call<SectionDay>(
    apiClient.get("/attendance/monthly/day", {
      params: { section_id: sectionId, date },
    }),
  );

export const getStudentAttendance = (studentId: string, month: string) =>
  call<StudentAttendance>(
    apiClient.get(`/attendance/students/${studentId}`, { params: { month } }),
  );

// ---------------------------------------------------------------- fines and waivers (#56)

export type FineKind = "absent" | "late" | "missing_later";
export type FineStatus =
  | "due"
  | "partly_paid"
  | "paid"
  | "waived"
  | "partly_waived";

export type FineWaiver = {
  id: string;
  batch_id: string;
  amount: number;
  reason: string;
  by: string | null;
  at: string;
};

export type Fine = {
  id: string;
  date: string;
  kind: FineKind;
  amount: number;
  waived: number;
  paid: number;
  due: number;
  status: FineStatus;
  student: {
    id: string;
    name: string;
    name_bn: string | null;
    roll_number: number | null;
  };
  section: AttendanceSection;
  roll_call: {
    key: string;
    period_number: number | null;
    kind: "once_a_day" | "period";
  } | null;
  /** Who submitted the roll call that caused the fine. */
  owner: { user_id: string | null; name: string | null };
  rule_version_id: string | null;
  waivers: FineWaiver[];
};

export type FineTotals = {
  count: number;
  amount: number;
  waived: number;
  paid: number;
  due: number;
};

export type FineList = { items: Fine[]; totals: FineTotals };

export type FineFilters = {
  month?: string;
  class_level_id?: string;
  section_id?: string;
  student_id?: string;
  status?: FineStatus;
};

/** One fine, a student's month or (admin only) a section's month. `amount`
 * = taka to waive in total, oldest fine first; omit to waive everything owed. */
export type WaiverInput = {
  fine_id?: string;
  student_id?: string;
  section_id?: string;
  month?: string;
  amount?: number;
  reason: string;
};

export type WaiverResult = {
  batch_id: string;
  count: number;
  total: number;
  items: Fine[];
};

const finesPath = (mine: boolean) =>
  mine ? "/me/attendance/fines" : "/attendance/fines";

export const getFines = (filters: FineFilters, mine = false) =>
  call<FineList>(apiClient.get(finesPath(mine), { params: filters }));

export const waiveFines = (body: WaiverInput, mine = false) =>
  call<WaiverResult>(apiClient.post(`${finesPath(mine)}/waivers`, body));

// ---------------------------------------------------------------- live panels (admin dashboard, teacher My Today)

/** done = submitted; now = its bell window is running; upcoming; overdue =
 * the window has ended (today it can still be taken); due = no bell window. */
export type LiveState = "done" | "now" | "upcoming" | "overdue" | "due";

export type LiveTeacher = { id: string; name: string; name_bn: string | null };

export type LiveRollCall = {
  key: string;
  date: string;
  kind: "once_a_day" | "period";
  period_number: number | null;
  last: boolean;
  section: TodaySection;
  subject: TodaySubject | null;
  group_label: string | null;
  /** Who takes it today (the cover teacher when covered); null = admin only. */
  teacher: LiveTeacher | null;
  admin_only: boolean;
  /** The routine's own teacher when someone else covers the period. */
  covering_for: LiveTeacher | null;
  /** "HH:MM" in Dhaka; null when the section has no published routine. */
  starts_at: string | null;
  ends_at: string | null;
  state: LiveState;
};

export type LiveBacklogDay = { date: string; items: LiveRollCall[] };

type LiveBase = {
  date: string;
  /** Server time of this answer (ISO). */
  generated_at: string;
  /** How often to poll (Owner setting, 60 by default). */
  refresh_seconds: number;
  counts: Record<LiveState | "total", number>;
  items: LiveRollCall[];
  /** Earlier school days (up to `backlog_days`) with roll calls never taken. */
  backlog: LiveBacklogDay[];
  backlog_days: number;
};

export type AttendanceLive = LiveBase & { backlog_count: number };

export type MyAttendanceLive = LiveBase & {
  /** The teacher's own periods that someone else covers today. */
  covered_by_others: LiveRollCall[];
};

export const getAttendanceLive = () =>
  call<AttendanceLive>(apiClient.get("/attendance/live"));

export const getMyAttendanceLive = () =>
  call<MyAttendanceLive>(apiClient.get("/me/attendance/live"));
