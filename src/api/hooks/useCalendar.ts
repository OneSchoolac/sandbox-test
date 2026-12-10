// React Query hooks for the academic calendar. Queries never toast; mutations
// go through useSchoolMutation (toast on success and failure).
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { DateSettings } from "@/lib/dates";
import * as api from "../services/calendarService";
import { updateAcademicYear, type YearPatch } from "../services/schoolService";
import { meQueryKey } from "./useMe";
import { routineKeys } from "./useRoutine";
import { schoolKeys, useSchoolMutation } from "./useSchool";

const STALE = 30_000;

export const calendarKeys = {
  all: ["calendar"] as const,
  entries: (yearId: string) => ["calendar", "entries", yearId] as const,
  days: (params: api.DaysParams) => ["calendar", "days", params] as const,
  upcoming: (days: number) => ["calendar", "upcoming", days] as const,
  check: (yearId: string) => ["calendar", "check", yearId] as const,
  revisions: (yearId: string) => ["calendar", "revisions", yearId] as const,
  mine: (params: api.MyCalendarParams) => ["calendar", "mine", params] as const,
  templates: (yearId: string) => ["calendar", "templates", yearId] as const,
  notice: (yearId: string, number: number) => ["calendar", "notice", yearId, number] as const,
  terms: (yearId: string) => ["calendar", "terms", yearId] as const,
  feed: ["calendar", "feed"] as const,
};

/** Everything a calendar change can move: years (counts), calendar reads, routine days. */
const touched = [schoolKeys.years, calendarKeys.all, routineKeys.all];

/** Per-screen handlers: close a sheet on success, put field errors on a form. */
type Handlers<TData, TVars> = {
  onSuccess?: (data: TData, vars: TVars) => void;
  /** Return true when the error is handled (e.g. shown on form fields). */
  onError?: (err: unknown, vars: TVars) => boolean | void;
};

export const useCalendarEntries = (yearId: string | undefined) =>
  useQuery({
    queryKey: calendarKeys.entries(yearId ?? ""),
    queryFn: () => api.listEntries(yearId!),
    enabled: !!yearId,
    staleTime: STALE,
  });

export const useCalendarDays = (params: api.DaysParams | undefined) =>
  useQuery({
    queryKey: calendarKeys.days(params ?? { from: "", to: "" }),
    queryFn: () => api.getDays(params!),
    enabled: !!params,
    staleTime: STALE,
    placeholderData: keepPreviousData,
  });

/** The signed-in person's calendar (`calendar:read`): staff day, or a child's class. */
export const useMyCalendar = (params: api.MyCalendarParams) =>
  useQuery({
    queryKey: calendarKeys.mine(params),
    queryFn: () => api.getMyCalendar(params),
    staleTime: STALE,
    placeholderData: keepPreviousData,
  });

export const useUpcoming = (days = 30, enabled = true) =>
  useQuery({
    queryKey: calendarKeys.upcoming(days),
    queryFn: () => api.getUpcoming(days),
    enabled,
    staleTime: STALE,
  });

export const useCalendarCheck = (yearId: string | undefined, enabled = true) =>
  useQuery({
    queryKey: calendarKeys.check(yearId ?? ""),
    queryFn: () => api.checkYear(yearId!),
    enabled: !!yearId && enabled,
  });

export const useCalendarRevisions = (
  yearId: string | undefined,
  enabled = true,
) =>
  useQuery({
    queryKey: calendarKeys.revisions(yearId ?? ""),
    queryFn: () => api.listRevisions(yearId!),
    enabled: !!yearId && enabled,
    staleTime: STALE,
  });

export const useCreateEntry = (
  yearId: string,
  opts: Handlers<
    Awaited<ReturnType<typeof api.createEntry>>,
    api.EntryBody
  > = {},
) =>
  useSchoolMutation<api.EntryBody, Awaited<ReturnType<typeof api.createEntry>>>(
    {
      mutationFn: (body) => api.createEntry(yearId, body),
      invalidate: touched,
      ...opts,
      success: (data) =>
        data.revision
          ? `${data.entry.title} added (revision ${data.revision})`
          : `${data.entry.title} added`,
    },
  );

export const useUpdateEntry = (
  opts: Handlers<
    Awaited<ReturnType<typeof api.updateEntry>>,
    { id: string; body: Partial<api.EntryBody> }
  > = {},
) =>
  useSchoolMutation<
    { id: string; body: Partial<api.EntryBody> },
    Awaited<ReturnType<typeof api.updateEntry>>
  >({
    mutationFn: ({ id, body }) => api.updateEntry(id, body),
    invalidate: touched,
    ...opts,
    success: (data) =>
      data.revision
        ? `${data.entry.title} saved (revision ${data.revision})`
        : `${data.entry.title} saved`,
  });

export const useCancelEntry = (
  opts: Handlers<
    Awaited<ReturnType<typeof api.cancelEntry>>,
    { id: string; title: string; amendment?: api.Amendment }
  > = {},
) =>
  useSchoolMutation<
    { id: string; title: string; amendment?: api.Amendment },
    Awaited<ReturnType<typeof api.cancelEntry>>
  >({
    mutationFn: ({ id, amendment }) => api.cancelEntry(id, amendment),
    invalidate: touched,
    ...opts,
    success: (data, vars) =>
      data.deleted ? `${vars.title} removed` : `${vars.title} cancelled`,
  });

export const usePublishYear = (
  opts: Handlers<
    Awaited<ReturnType<typeof api.publishYear>>,
    { id: string; acknowledge: boolean }
  > = {},
) =>
  useSchoolMutation<
    { id: string; acknowledge: boolean },
    Awaited<ReturnType<typeof api.publishYear>>
  >({
    mutationFn: ({ id, acknowledge }) => api.publishYear(id, acknowledge),
    invalidate: touched,
    ...opts,
    success: (year) => `${year.name} calendar published`,
  });

export const useCloseYear = (
  opts: Handlers<Awaited<ReturnType<typeof api.closeYear>>, string> = {},
) =>
  useSchoolMutation<string, Awaited<ReturnType<typeof api.closeYear>>>({
    mutationFn: api.closeYear,
    invalidate: touched,
    ...opts,
    success: (year) => `${year.name} closed`,
  });

export const useUpdateYear = (
  opts: Handlers<
    Awaited<ReturnType<typeof updateAcademicYear>>,
    { id: string; body: YearPatch }
  > = {},
) =>
  useSchoolMutation<
    { id: string; body: YearPatch },
    Awaited<ReturnType<typeof updateAcademicYear>>
  >({
    mutationFn: ({ id, body }) => updateAcademicYear(id, body),
    invalidate: touched,
    ...opts,
    success: (year) => `${year.name} saved`,
  });

/** Preview a change on a published year; saves nothing, never toasts. */
export const useImpactPreview = (yearId: string) =>
  useMutation({ mutationFn: (body: api.ImpactBody) => api.previewImpact(yearId, body) });

/** Which entries a rollover would copy; saves nothing, never toasts. */
export const useRolloverPreview = (yearId: string) =>
  useMutation({ mutationFn: (body: api.RolloverBody) => api.previewRollover(yearId, body) });

export const useRollover = (yearId: string, opts: Handlers<Awaited<ReturnType<typeof api.rollOver>>, api.RolloverBody> = {}) =>
  useSchoolMutation({
    mutationFn: (body: api.RolloverBody) => api.rollOver(yearId, body),
    invalidate: touched,
    success: (out) => `${out.year.name} drafted with ${out.copied} entries`,
    ...opts,
  });

/** Published national lists that fit a year (Admin). */
export const useYearTemplates = (yearId: string, enabled = true) =>
  useQuery({
    queryKey: calendarKeys.templates(yearId),
    queryFn: () => api.listYearTemplates(yearId),
    enabled,
  });

export const useImportTemplate = (
  yearId: string,
  opts: Handlers<Awaited<ReturnType<typeof api.importTemplate>>, api.TemplateImport> = {}
) =>
  useSchoolMutation({
    mutationFn: (body: api.TemplateImport) => api.importTemplate(yearId, body),
    invalidate: touched,
    success: (out) =>
      out.created
        ? `${out.created} dates added${out.revision ? ` as amendment r${out.revision}` : ""}`
        : "Nothing new to add",
    ...opts,
  });

/** The notice text the server would write for a revision; reads only. */
export const useNoticePreview = (yearId: string, number: number) =>
  useQuery({
    queryKey: calendarKeys.notice(yearId, number),
    queryFn: () => api.previewNotice(yearId, number),
    retry: false,
  });

export const useDraftNotice = (
  yearId: string,
  opts: Handlers<Awaited<ReturnType<typeof api.draftNotice>>, number> = {}
) =>
  useSchoolMutation({
    mutationFn: (number: number) => api.draftNotice(yearId, number),
    invalidate: [["school", "notices"]],
    success: () => "Notice saved as a draft in Notices",
    ...opts,
  });

/** Save how the school shows dates; every page reads them from /auth/me. */
export const useSaveDateSettings = (opts: Handlers<DateSettings, DateSettings> = {}) =>
  useSchoolMutation({
    mutationFn: (body: DateSettings) => api.putDateSettings(body),
    invalidate: [meQueryKey],
    success: () => "Date display saved",
    ...opts,
  });

/** A year's terms with their school days (phase 3). */
export const useTerms = (yearId: string | undefined) =>
  useQuery({
    queryKey: calendarKeys.terms(yearId ?? ""),
    queryFn: () => api.getTerms(yearId!),
    enabled: !!yearId,
  });

export const useSaveTerms = (
  yearId: string,
  opts: Handlers<Awaited<ReturnType<typeof api.putTerms>>, api.TermBody[]> = {}
) =>
  useSchoolMutation({
    mutationFn: (items: api.TermBody[]) => api.putTerms(yearId, items),
    invalidate: [calendarKeys.all],
    success: (out) => (out.items.length ? `${out.items.length} terms saved` : "Terms removed"),
    ...opts,
  });

/** The signed-in person's calendar-app link (status only; the URL is shown once). */
export const useCalendarFeed = (enabled = true) =>
  useQuery({ queryKey: calendarKeys.feed, queryFn: api.getCalendarFeed, enabled });

export const useCreateCalendarFeed = (opts: Handlers<Awaited<ReturnType<typeof api.createCalendarFeed>>, void> = {}) =>
  useSchoolMutation({
    mutationFn: () => api.createCalendarFeed(),
    invalidate: [calendarKeys.feed],
    ...opts,
  });

export const useDeleteCalendarFeed = (opts: Handlers<api.CalendarFeedStatus, void> = {}) =>
  useSchoolMutation({
    mutationFn: () => api.deleteCalendarFeed(),
    invalidate: [calendarKeys.feed],
    success: () => "Calendar link turned off",
    ...opts,
  });
