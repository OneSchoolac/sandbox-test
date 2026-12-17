// React Query hooks for attendance. Queries never toast; callers toast.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "../services/attendanceService";

const STALE = 30_000;

export const attendanceKeys = {
  all: ["attendance"] as const,
  /** `instituteId` for the Owner console; none for the school. */
  rules: (instituteId?: string) =>
    ["attendance", "rules", instituteId ?? "school"] as const,
  /** The signed-in teacher's roll calls for today (#53). */
  today: ["attendance", "today"] as const,
  rollCall: (key: string) => ["attendance", "roll-call", key] as const,
  /** Admin Today overview for a date (#55); "today" = the school's today. */
  overview: (date?: string) =>
    ["attendance", "overview", date ?? "today"] as const,
  /** Live panels: the school's (admin dashboard) and the teacher's own. */
  live: ["attendance", "live", "school"] as const,
  myLive: ["attendance", "live", "me"] as const,
};

export const useAttendanceRules = (instituteId?: string) =>
  useQuery({
    queryKey: attendanceKeys.rules(instituteId),
    queryFn: () => api.getAttendanceRules(instituteId),
    staleTime: STALE,
  });

// ---------------------------------------------------------------- admin Today (#55)

export const useAttendanceToday = (date?: string) =>
  useQuery({
    queryKey: attendanceKeys.overview(date),
    queryFn: () => api.getAttendanceToday(date),
    staleTime: STALE,
  });

// ---------------------------------------------------------------- live panels

/** Polled by the panel itself (`useLiveRefresh`), so no interval here. */
export const useAttendanceLive = (enabled = true) =>
  useQuery({
    queryKey: attendanceKeys.live,
    queryFn: api.getAttendanceLive,
    enabled,
  });

export const useMyAttendanceLive = (enabled = true) =>
  useQuery({
    queryKey: attendanceKeys.myLive,
    queryFn: api.getMyAttendanceLive,
    enabled,
  });

// ---------------------------------------------------------------- roll calls (#53)

export const useMyRollCallsToday = (enabled = true) =>
  useQuery({
    queryKey: attendanceKeys.today,
    queryFn: api.getMyRollCallsToday,
    staleTime: STALE,
    enabled,
  });

export const useRollCall = (key: string) =>
  useQuery({
    queryKey: attendanceKeys.rollCall(key),
    queryFn: () => api.getRollCall(key),
    staleTime: STALE,
    // A dropped connection must not wipe the register the teacher is marking.
    retry: 1,
  });

// ---------------------------------------------------------------- monthly sheet and fines (#56)

export const monthlyKeys = {
  sections: ["attendance", "sections"] as const,
  sheet: (sectionId: string, month: string) =>
    ["attendance", "monthly", sectionId, month] as const,
  day: (sectionId: string, date: string) =>
    ["attendance", "monthly-day", sectionId, date] as const,
  student: (studentId: string, month: string) =>
    ["attendance", "student", studentId, month] as const,
};

export const fineKeys = {
  all: ["attendance", "fines"] as const,
  list: (filters: api.FineFilters, mine: boolean) =>
    ["attendance", "fines", mine ? "mine" : "school", filters] as const,
};

export const useAttendanceSections = () =>
  useQuery({
    queryKey: monthlyKeys.sections,
    queryFn: api.getAttendanceSections,
    staleTime: 5 * 60_000,
  });

export const useMonthlySheet = (sectionId: string | undefined, month: string) =>
  useQuery({
    queryKey: monthlyKeys.sheet(sectionId ?? "", month),
    queryFn: () => api.getMonthlySheet(sectionId as string, month),
    enabled: !!sectionId,
    staleTime: STALE,
  });

export const useSectionDay = (sectionId: string, date: string | null) =>
  useQuery({
    queryKey: monthlyKeys.day(sectionId, date ?? ""),
    queryFn: () => api.getSectionDay(sectionId, date as string),
    enabled: !!date,
    staleTime: STALE,
  });

export const useStudentAttendance = (
  studentId: string,
  month: string,
  enabled = true,
) =>
  useQuery({
    queryKey: monthlyKeys.student(studentId, month),
    queryFn: () => api.getStudentAttendance(studentId, month),
    enabled,
    staleTime: STALE,
  });

export const useFines = (filters: api.FineFilters, mine = false) =>
  useQuery({
    queryKey: fineKeys.list(filters, mine),
    queryFn: () => api.getFines(filters, mine),
    staleTime: STALE,
  });

export function useWaiveFines(mine = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: api.WaiverInput) => api.waiveFines(body, mine),
    onSuccess: () => client.invalidateQueries({ queryKey: fineKeys.all }),
  });
}
