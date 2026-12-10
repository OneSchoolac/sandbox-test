// Academic calendar API (docs/prd/dashboard/10-academic-calendar.md). Reads
// need `classes_subjects:read`; writes, publish and close need
// `classes_subjects:manage` (Admin only). Dates are "YYYY-MM-DD".
import { apiClient } from "../clients/apiClient";
import type { DateSettings } from "@/lib/dates";
import { call } from "./identityService";
import type { ApiAcademicYear } from "./schoolService";

export type EntryKind =
  | "holiday"
  | "vacation"
  | "closure"
  | "staff_day"
  | "short_day"
  | "makeup_day"
  | "event"
  | "deadline";
export type DayEffect = "closed" | "open" | "short" | "staff_only" | "none";
export type EntrySource = "govt" | "board" | "school" | "discretionary";
export type AmendmentReason =
  | "govt_notice"
  | "moon_sighting"
  | "weather"
  | "unrest"
  | "correction"
  | "other";

export type Amendment = {
  reason: AmendmentReason;
  reference?: string | null;
  note?: string | null;
};

type Named = { id: string; name: string };

export type ApiCalendarEntry = {
  id: string;
  academic_year_id: string;
  kind: EntryKind;
  title: string;
  title_bn: string | null;
  starts_on: string;
  ends_on: string;
  day_effect: DayEffect;
  source: EntrySource;
  is_tentative: boolean;
  reference: string | null;
  note: string | null;
  visible_to_families: boolean;
  state: "active" | "cancelled";
  created_in_revision: number | null;
  bell_schedule: Named | null;
  class_levels: Named[];
  bell_schedules: Named[];
};

export type EntryBody = {
  kind: EntryKind;
  title: string;
  title_bn: string | null;
  starts_on: string;
  ends_on: string;
  bell_schedule_id: string | null;
  source: EntrySource;
  is_tentative: boolean;
  reference: string | null;
  note: string | null;
  visible_to_families: boolean;
  class_level_ids: string[];
  bell_schedule_ids: string[];
  amendment?: Amendment;
};

export type ResolvedDay = {
  date: string;
  weekday: number;
  in_year: boolean;
  weekend: boolean;
  effect: Exclude<DayEffect, "none">;
  is_school_day: boolean;
  bell_schedule_id: string | null;
  tentative: boolean;
  entry_ids: string[];
  academic_year_id: string | null;
};

export type CalendarExam = {
  id: string;
  name: string;
  exam_type: string | null;
  status: string;
  starts_on: string;
  ends_on: string;
  class_level_ids: string[];
};

export type DaysResponse = {
  from: string;
  to: string;
  days: ResolvedDay[];
  entries: ApiCalendarEntry[];
  exams: CalendarExam[];
  /** Terms that overlap the range (phase 3). */
  terms: ApiTerm[];
};

export type DaysParams = {
  from: string;
  to: string;
  section_id?: string;
  class_level_id?: string;
  bell_schedule_id?: string;
  staff?: boolean;
  preview_year_id?: string;
};

/** A compact resolved day, as routine responses carry it. */
export type BriefDay = {
  date: string;
  effect: ResolvedDay["effect"];
  is_school_day: boolean;
  in_year: boolean;
  weekend: boolean;
  tentative: boolean;
  bell_schedule_id: string | null;
  /** Title of the entry that decided the day, if any. */
  title: string | null;
  kind: EntryKind | null;
  /** Events and deadlines that day (they don't change it). */
  events: string[];
};

export type CalendarWarning = {
  kind:
    | "weekly_pattern_unset"
    | "exam_on_closed_day"
    | "tentative_entries"
    | "few_school_days";
  message: string;
  exam_id?: string;
};

export type UpcomingItem = {
  type: "entry" | "exam";
  kind: EntryKind | "exam";
  id: string;
  title: string;
  title_bn: string | null;
  starts_on: string;
  ends_on: string;
  is_tentative: boolean;
  audience: string[];
};

export type ApiRevision = {
  id: string;
  number: number;
  reason: AmendmentReason | "initial";
  reference: string | null;
  note: string | null;
  published_at: string;
  changes: {
    entry_id: string | null;
    action: "create" | "update" | "cancel" | "year_dates";
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
  }[];
};

type Written = { entry: ApiCalendarEntry; revision: number | null };

export const listEntries = (yearId: string, includeCancelled = false) =>
  call<{ items: ApiCalendarEntry[]; total: number }>(
    apiClient.get(`/academic-years/${yearId}/calendar/entries`, {
      params: { include_cancelled: includeCancelled },
    }),
  );
export const createEntry = (yearId: string, body: EntryBody) =>
  call<Written>(
    apiClient.post(`/academic-years/${yearId}/calendar/entries`, body),
  );
export const updateEntry = (entryId: string, body: Partial<EntryBody>) =>
  call<Written>(apiClient.patch(`/calendar/entries/${entryId}`, body));
export const cancelEntry = (entryId: string, amendment?: Amendment) =>
  call<{ deleted: boolean; revision: number | null }>(
    apiClient.post(`/calendar/entries/${entryId}/cancel`, { amendment }),
  );

export const getDays = (params: DaysParams) =>
  call<DaysResponse>(apiClient.get("/calendar/days", { params }));
export const getUpcoming = (days = 30) =>
  call<{ from: string; to: string; items: UpcomingItem[] }>(
    apiClient.get("/calendar/upcoming", { params: { days } }),
  );

export const checkYear = (yearId: string) =>
  call<{ warnings: CalendarWarning[]; school_days: number }>(
    apiClient.get(`/academic-years/${yearId}/calendar/check`),
  );
export const publishYear = (yearId: string, acknowledgeWarnings: boolean) =>
  call<ApiAcademicYear>(
    apiClient.post(`/academic-years/${yearId}/publish`, {
      acknowledge_warnings: acknowledgeWarnings,
    }),
  );
export const closeYear = (yearId: string) =>
  call<ApiAcademicYear>(apiClient.post(`/academic-years/${yearId}/close`));
export const listRevisions = (yearId: string) =>
  call<{ items: ApiRevision[]; total: number }>(
    apiClient.get(`/academic-years/${yearId}/calendar/revisions`),
  );

// ---------------------------------------------------------------- read view (calendar:read)

export type CalendarChild = {
  id: string;
  name: string;
  section_id: string;
  class_level_id: string;
  section: string;
};

export type MyCalendar = {
  from: string;
  to: string;
  viewer: "staff" | "family";
  children: CalendarChild[];
  student_id: string | null;
  days: (ResolvedDay & { title: string | null })[];
  entries: ApiCalendarEntry[];
  exams: CalendarExam[];
  /** Latest amendments (revision > 0), newest first. */
  changes: { number: number; reason: string; published_at: string; note: string | null }[];
  terms: ApiTerm[];
};

export type MyCalendarParams = { from: string; to: string; student_id?: string };

export const getMyCalendar = (params: MyCalendarParams) =>
  call<MyCalendar>(apiClient.get("/me/calendar", { params }));

// ---------------------------------------------------------------- impact preview

export type ImpactBody = {
  entry_id?: string;
  cancel?: boolean;
  change?: Partial<EntryBody>;
};

export type CalendarImpact = {
  from: string;
  to: string;
  /** Everyone first, then staff, classes and shifts the change touches. */
  summary: {
    key: string;
    label: string;
    school_days_lost: number;
    school_days_gained: number;
    days_changed: number;
  }[];
  days: { date: string; before: ResolvedDay["effect"]; after: ResolvedDay["effect"] }[];
  exams: { id: string; name: string; dates: string[] }[];
  cover: { id: string; date: string; class_section_id: string }[];
  past_dates: string[];
  needs_confirmation: boolean;
};

export const previewImpact = (yearId: string, body: ImpactBody) =>
  call<CalendarImpact>(apiClient.post(`/academic-years/${yearId}/calendar/impact`, body));

// ---------------------------------------------------------------- rollover

export type RolloverBody = { name: string; starts_on: string; ends_on: string };

export type RolloverItem = {
  entry_id: string;
  kind: EntryKind;
  title: string;
  source: string;
  starts_on: string;
  ends_on: string;
  new_starts_on: string;
  new_ends_on: string;
  copy: boolean;
  tentative: boolean;
  skip_reason: string | null;
  warning: string | null;
};

export type RolloverPlan = {
  items: RolloverItem[];
  copied: number;
  skipped: number;
  /** Terms moved one year on, clipped to the new year. */
  terms: { name: string; name_bn: string | null; starts_on: string; ends_on: string }[];
};

export const previewRollover = (yearId: string, body: RolloverBody) =>
  call<RolloverPlan>(apiClient.post(`/academic-years/${yearId}/rollover/preview`, body));

export const rollOver = (yearId: string, body: RolloverBody) =>
  call<{ year: ApiAcademicYear; copied: number; skipped: number }>(
    apiClient.post(`/academic-years/${yearId}/rollover`, body),
  );

// ---------------------------------------------------------------- import a holiday template (D1)

export type YearTemplate = {
  id: string;
  name: string;
  year: number;
  level: string;
  reference: string | null;
  published_at: string;
  /** The list's level fits this school's type; shown first. */
  suggested: boolean;
  items: {
    id: string;
    kind: EntryKind;
    title: string;
    title_bn: string | null;
    starts_on: string;
    ends_on: string;
    is_tentative: boolean;
    imported: boolean;
    outside_year: boolean;
  }[];
};

export type TemplateImport = { template_id: string; item_ids?: string[]; amendment?: Amendment };

export const listYearTemplates = (yearId: string) =>
  call<{ items: YearTemplate[] }>(apiClient.get(`/academic-years/${yearId}/calendar/templates`));

export const importTemplate = (yearId: string, body: TemplateImport) =>
  call<{ created: number; skipped: number; revision: number | null }>(
    apiClient.post(`/academic-years/${yearId}/calendar/import-template`, body),
  );

// ---------------------------------------------------------------- notice draft for families

export const previewNotice = (yearId: string, number: number) =>
  call<{ title: string; body: string }>(
    apiClient.get(`/academic-years/${yearId}/calendar/revisions/${number}/notice`),
  );

export const draftNotice = (yearId: string, number: number) =>
  call<{ notice_id: string; title: string }>(
    apiClient.post(`/academic-years/${yearId}/calendar/revisions/${number}/notice`),
  );

// ---------------------------------------------------------------- date display (D12)

export const putDateSettings = (body: DateSettings) =>
  call<DateSettings>(apiClient.put("/school/date-settings", body));

// ---------------------------------------------------------------- terms (phase 3, D4)

export type ApiTerm = {
  id: string;
  academic_year_id: string;
  name: string;
  name_bn: string | null;
  starts_on: string;
  ends_on: string;
};

export type TermStats = ApiTerm & {
  /** School days for everyone in the term, and those already past. */
  school_days: number;
  school_days_done: number;
  is_current: boolean;
};

export type TermBody = { name: string; name_bn: string | null; starts_on: string; ends_on: string };

export const getTerms = (yearId: string) =>
  call<{ items: TermStats[] }>(apiClient.get(`/academic-years/${yearId}/terms`));

export const putTerms = (yearId: string, items: TermBody[]) =>
  call<{ items: TermStats[] }>(apiClient.put(`/academic-years/${yearId}/terms`, { items }));

// ---------------------------------------------------------------- calendar-app feed (ICS, phase 3)

export type CalendarFeedStatus = { active: boolean; created_at: string | null; last_used_at: string | null };

export const getCalendarFeed = () => call<CalendarFeedStatus>(apiClient.get("/me/calendar/feed"));

/** A new private link; any earlier one stops working. The URL is shown once. */
export const createCalendarFeed = () =>
  call<CalendarFeedStatus & { url: string }>(apiClient.post("/me/calendar/feed"));

export const deleteCalendarFeed = () => call<CalendarFeedStatus>(apiClient.delete("/me/calendar/feed"));
