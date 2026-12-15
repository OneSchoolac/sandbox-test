// Class routine API (docs/prd/dashboard/09-class-routine.md). Routines are read
// with `routine:read` (students: own class; guardians: children's classes);
// bell times, rooms and teacher weeks need `classes_subjects:read`; every write
// needs `classes_subjects:manage`.
// Weekdays use 0 = Monday … 6 = Sunday, like the school profile.
import { apiClient } from "../clients/apiClient";
import type { BriefDay } from "./calendarService";
import { call } from "./identityService";

export type PeriodKind = "class" | "break";

/** A short day for one period: other times that weekday, or not held. */
export type PeriodDay = {
  weekday: number;
  is_off: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

export type ApiPeriod = {
  id: string;
  sort_order: number;
  label: string;
  kind: PeriodKind;
  /** "HH:MM" */
  starts_at: string;
  ends_at: string;
  days: PeriodDay[];
};

export type ApiBellSchedule = {
  id: string;
  name: string;
  weekdays: number[];
  periods: ApiPeriod[];
  routine_count: number;
};

export type PeriodBody = Omit<ApiPeriod, "id" | "sort_order"> & {
  id?: string;
};


export type BellScheduleBody = {
  name: string;
  weekdays: number[];
  periods: PeriodBody[];
};

export type ApiRoom = {
  id: string;
  name: string;
  building: string | null;
  capacity: number | null;
  archived: boolean;
  class_count: number;
};

export type RoomBody = {
  name: string;
  building?: string | null;
  capacity?: number | null;
};

export type RoutineStatus = "draft" | "published";

export type ApiRoutineEntry = {
  id: string;
  class_section_id: string;
  section_label: string;
  weekday: number;
  bell_period_id: string;
  period_label: string;
  starts_at: string;
  ends_at: string;
  subject: { id: string; name: string; name_bn: string | null; code: string } | null;
  /** Activity name when there is no subject, e.g. "Assembly". */
  title: string | null;
  teacher: { id: string; name: string; status: "active" | "leave" | "former" } | null;
  room: { id: string; name: string; archived: boolean } | null;
  group_label: string | null;
  note: string | null;
  combine_id: string | null;
  combined_with: { class_section_id: string; label: string }[];
};

export type ApiSectionRoutine = {
  section: {
    id: string;
    label: string;
    /** Absent until the API restarts with the field (2026-12-15). */
    class_level_id?: string;
    class_level_name: string;
    section_name: string | null;
    academic_year: { id: string; name: string } | null;
    class_teacher: { id: string; name: string } | null;
    student_count: number;
  };
  /** Null when there is no routine yet, or (for non-admins) it is a draft. */
  routine: {
    id: string;
    status: RoutineStatus;
    note: string | null;
    bell_schedule_id: string;
    published_at: string | null;
    updated_at: string;
  } | null;
  schedule: Omit<ApiBellSchedule, "routine_count"> | null;
  entries: ApiRoutineEntry[];
  /** The section's subject list, each with its assigned teacher. */
  subjects: {
    id: string;
    name: string;
    code: string;
    teacher: { id: string; name: string } | null;
  }[];
  /** Periods a week planned for the class level. */
  targets: SubjectTarget[];
  teacher_daily_limit: number;
  /** Cover and cancellations for the next two weeks (published routines). */
  changes: ApiSubstitution[];
};

export type SubjectTarget = { subject_id: string; periods_per_week: number };

export type ApiSubstitution = {
  id: string;
  entry_id: string;
  /** "YYYY-MM-DD" */
  on_date: string;
  is_cancelled: boolean;
  note: string | null;
  substitute: { id: string; name: string } | null;
  entry: ApiRoutineEntry | null;
};

export type CoverOptions = {
  entry: ApiRoutineEntry;
  on_date: string;
  teacher_daily_limit: number;
  teachers: {
    id: string;
    name: string;
    classes_that_day: number;
    busy_with: string | null;
    covering: boolean;
  }[];
  current: ApiSubstitution | null;
};

export type CoverBoard = {
  on_date: string;
  weekday: number;
  academic_year: { id: string; name: string } | null;
  /** The date as the published calendar sees it for everyone. */
  calendar_day: BriefDay;
  entries: ApiRoutineEntry[];
  substitutions: ApiSubstitution[];
  on_leave: { id: string; name: string }[];
};

export type MoveBody = {
  weekday: number;
  bell_period_id: string;
  swap_with_entry_id?: string | null;
  dry_run?: boolean;
};

export type MoveResult = CheckResult & { moved: boolean };

export type CopyReport = {
  copied: number;
  skipped: number;
  teachers_left_blank: number;
  rooms_left_blank: number;
};

export type ApiRoutineOverview = {
  academic_year: { id: string; name: string; is_current: boolean } | null;
  items: {
    class_section_id: string;
    label: string;
    class_level_id: string;
    class_level_name: string;
    section_name: string | null;
    routine: {
      id: string;
      status: RoutineStatus;
      bell_schedule_id: string;
      entry_count: number;
      published_at: string | null;
      updated_at: string;
    } | null;
  }[];
};

export type ApiWeek = {
  of: { kind: "teacher" | "room"; id: string; name: string };
  academic_year: { id: string; name: string } | null;
  weekdays: number[];
  entries: ApiRoutineEntry[];
  changes: ApiSubstitution[];
  /** Teacher weeks only: the next 14 days as the calendar resolves them for staff. */
  calendar?: BriefDay[];
};

export type EntryBody = {
  weekday: number;
  bell_period_id: string;
  subject_id: string | null;
  title: string | null;
  teacher_profile_id: string | null;
  room_id: string | null;
  group_label: string | null;
  note: string | null;
  /** Other sections taught together with this one (a combined class). */
  combine_section_ids: string[];
};

export type ClashKind = "teacher" | "room" | "section";

export type ApiClash = {
  kind: ClashKind;
  message: string;
  entry_id: string;
  class_section_id: string;
  section_label: string;
  what: string;
  weekday: number;
  period_label: string;
  starts_at: string;
  ends_at: string;
};

export type ApiWarning = { kind: string; message: string };

export type CheckResult = { clashes: ApiClash[]; warnings: ApiWarning[] };

/** Busy teacher / room id → what they are doing at that slot. */
export type Availability = {
  teachers: Record<string, string>;
  rooms: Record<string, string>;
};

// ---------------------------------------------------------------- rooms

export const listRooms = () =>
  call<{ items: ApiRoom[]; total: number }>(apiClient.get("/rooms"));
export const createRoom = (body: RoomBody) =>
  call<ApiRoom>(apiClient.post("/rooms", body));
export const updateRoom = (
  id: string,
  body: Partial<RoomBody> & { archived?: boolean }
) => call<ApiRoom>(apiClient.patch(`/rooms/${id}`, body));
export const getRoomWeek = (id: string) =>
  call<ApiWeek>(apiClient.get(`/rooms/${id}/routine`));

// ---------------------------------------------------------------- bell times

export const listBellSchedules = () =>
  call<{ items: ApiBellSchedule[]; total: number; default_weekdays: number[] }>(
    apiClient.get("/bell-schedules")
  );
export const createBellSchedule = (body: BellScheduleBody) =>
  call<ApiBellSchedule>(apiClient.post("/bell-schedules", body));
export const updateBellSchedule = (id: string, body: BellScheduleBody) =>
  call<ApiBellSchedule>(apiClient.put(`/bell-schedules/${id}`, body));
export const deleteBellSchedule = (id: string) =>
  call<void>(apiClient.delete(`/bell-schedules/${id}`));

// ---------------------------------------------------------------- routines

export const getRoutineOverview = (academicYearId?: string) =>
  call<ApiRoutineOverview>(
    apiClient.get("/routines", {
      params: academicYearId ? { academic_year_id: academicYearId } : {},
    })
  );
export const getSectionRoutine = (sectionId: string) =>
  call<ApiSectionRoutine>(apiClient.get(`/class-sections/${sectionId}/routine`));
export const putSectionRoutine = (
  sectionId: string,
  body: { bell_schedule_id: string; note: string | null }
) =>
  call<ApiSectionRoutine>(
    apiClient.put(`/class-sections/${sectionId}/routine`, body)
  );
export const clearSectionRoutine = (sectionId: string) =>
  call<void>(apiClient.delete(`/class-sections/${sectionId}/routine`));
export const publishRoutine = (sectionId: string, publish: boolean) =>
  call<ApiSectionRoutine>(
    apiClient.post(
      `/class-sections/${sectionId}/routine/${publish ? "publish" : "unpublish"}`
    )
  );
export const copyRoutine = (
  sectionId: string,
  body: {
    from_class_section_id: string;
    include_teachers: boolean;
    include_rooms: boolean;
  }
) =>
  call<ApiSectionRoutine & { report: CopyReport }>(
    apiClient.post(`/class-sections/${sectionId}/routine/copy`, body)
  );

// ---------------------------------------------------------------- classes

export const createEntry = (sectionId: string, body: EntryBody) =>
  call<{ entry: ApiRoutineEntry; warnings: ApiWarning[] }>(
    apiClient.post(`/class-sections/${sectionId}/routine/entries`, body)
  );
export const updateEntry = (id: string, body: EntryBody) =>
  call<{ entry: ApiRoutineEntry; warnings: ApiWarning[] }>(
    apiClient.put(`/routine-entries/${id}`, body)
  );
export const deleteEntry = (id: string, onlyThisSection = false) =>
  call<void>(
    apiClient.delete(`/routine-entries/${id}`, {
      params: onlyThisSection ? { only_this_section: true } : {},
    })
  );
export const checkEntry = (
  body: EntryBody & { class_section_id: string; exclude_entry_id?: string }
) => call<CheckResult>(apiClient.post("/routine-entries/check", body));
export const getAvailability = (params: {
  class_section_id: string;
  weekday: number;
  bell_period_id: string;
  exclude_entry_id?: string;
}) => call<Availability>(apiClient.get("/routine-availability", { params }));

// ---------------------------------------------------------------- people

export const getTeacherWeek = (teacherId: string) =>
  call<ApiWeek>(apiClient.get(`/teachers/${teacherId}/routine`));
export const getMyWeek = () => call<ApiWeek>(apiClient.get("/me/routine"));

// ---------------------------------------------------------------- drag and drop

export const moveEntry = (id: string, body: MoveBody) =>
  call<MoveResult>(apiClient.post(`/routine-entries/${id}/move`, body));

// ---------------------------------------------------------------- rules and targets

export type RoutineSettings = {
  teacher_daily_limit: number;
  updated_at: string | null;
};

export const getRoutineSettings = () =>
  call<RoutineSettings>(apiClient.get("/routine-settings"));
export const putRoutineSettings = (body: { teacher_daily_limit: number }) =>
  call<RoutineSettings>(apiClient.put("/routine-settings", body));
export const getInstituteRoutineSettings = (instituteId: string) =>
  call<RoutineSettings>(
    apiClient.get(`/platform/institutes/${instituteId}/routine-settings`)
  );
export const putInstituteRoutineSettings = (
  instituteId: string,
  body: { teacher_daily_limit: number }
) =>
  call<RoutineSettings>(
    apiClient.put(`/platform/institutes/${instituteId}/routine-settings`, body)
  );

export const getTargets = (levelId: string) =>
  call<{ class_level_id: string; class_level_name: string; targets: SubjectTarget[] }>(
    apiClient.get(`/class-levels/${levelId}/routine-targets`)
  );
export const putTargets = (levelId: string, targets: SubjectTarget[]) =>
  call<{ class_level_id: string; class_level_name: string; targets: SubjectTarget[] }>(
    apiClient.put(`/class-levels/${levelId}/routine-targets`, { targets })
  );

// ---------------------------------------------------------------- cover for one date

export const getCoverBoard = (onDate: string) =>
  call<CoverBoard>(apiClient.get("/routine-cover", { params: { on_date: onDate } }));
export const getCoverOptions = (entryId: string, onDate: string) =>
  call<CoverOptions>(
    apiClient.get(`/routine-entries/${entryId}/cover-options`, {
      params: { on_date: onDate },
    })
  );
export const putSubstitution = (
  entryId: string,
  onDate: string,
  body: {
    substitute_teacher_profile_id: string | null;
    is_cancelled: boolean;
    note: string | null;
  }
) =>
  call<{ substitution: ApiSubstitution; warnings: ApiWarning[] }>(
    apiClient.put(`/routine-entries/${entryId}/substitutions/${onDate}`, body)
  );
export const deleteSubstitution = (entryId: string, onDate: string) =>
  call<void>(apiClient.delete(`/routine-entries/${entryId}/substitutions/${onDate}`));

// ---------------------------------------------------------------- duplicating

export type DuplicateResult = {
  weekday: number;
  bell_period_id: string;
  clashes: ApiClash[];
  warnings: ApiWarning[];
  /** Why this box can't take the class at all (a break, a skipped period…). */
  error: string | null;
};

export const duplicateEntry = (
  id: string,
  body: { targets: { weekday: number; bell_period_id: string }[]; dry_run?: boolean }
) =>
  call<{ results: DuplicateResult[]; created: ApiRoutineEntry[] }>(
    apiClient.post(`/routine-entries/${id}/duplicate`, body)
  );
