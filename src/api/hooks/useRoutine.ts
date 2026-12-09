// React Query hooks for the class routine. Queries never toast; mutations go
// through useSchoolMutation (toast on success and failure).
import { useQuery } from "@tanstack/react-query";
import * as api from "../services/routineService";

const STALE = 30_000;

export const routineKeys = {
  all: ["routine"] as const,
  rooms: ["routine", "rooms"] as const,
  schedules: ["routine", "bell-schedules"] as const,
  overview: (yearId?: string) => ["routine", "overview", yearId ?? "current"] as const,
  section: (id: string) => ["routine", "section", id] as const,
  week: (kind: "teacher" | "room" | "me", id?: string) =>
    ["routine", "week", kind, id ?? "me"] as const,
  availability: (params: Parameters<typeof api.getAvailability>[0]) =>
    ["routine", "availability", params] as const,
  settings: ["routine", "settings"] as const,
  targets: (levelId: string) => ["routine", "targets", levelId] as const,
  cover: (onDate: string) => ["routine", "cover", onDate] as const,
  coverOptions: (entryId: string, onDate: string) =>
    ["routine", "cover-options", entryId, onDate] as const,
};

export const useRooms = (enabled = true) =>
  useQuery({ queryKey: routineKeys.rooms, queryFn: api.listRooms, enabled, staleTime: STALE });

export const useBellSchedules = (enabled = true) =>
  useQuery({
    queryKey: routineKeys.schedules,
    queryFn: api.listBellSchedules,
    enabled,
    staleTime: STALE,
  });

export const useRoutineOverview = (yearId?: string) =>
  useQuery({
    queryKey: routineKeys.overview(yearId),
    queryFn: () => api.getRoutineOverview(yearId),
    staleTime: STALE,
  });

export const useSectionRoutine = (sectionId: string | undefined) =>
  useQuery({
    queryKey: routineKeys.section(sectionId ?? ""),
    queryFn: () => api.getSectionRoutine(sectionId!),
    enabled: !!sectionId,
    staleTime: STALE,
  });

export const useWeek = (kind: "teacher" | "room" | "me", id?: string) =>
  useQuery({
    queryKey: routineKeys.week(kind, id),
    queryFn: () =>
      kind === "me"
        ? api.getMyWeek()
        : kind === "teacher"
          ? api.getTeacherWeek(id!)
          : api.getRoomWeek(id!),
    enabled: kind === "me" || !!id,
    staleTime: STALE,
  });

/** Busy teachers and rooms at one slot, for greying out pickers. */
export const useAvailability = (
  params: Parameters<typeof api.getAvailability>[0] | null
) =>
  useQuery({
    queryKey: routineKeys.availability(
      params ?? { class_section_id: "", weekday: 0, bell_period_id: "" }
    ),
    queryFn: () => api.getAvailability(params!),
    enabled: !!params,
    staleTime: 5_000,
  });

export const useRoutineSettings = (enabled = true) =>
  useQuery({
    queryKey: routineKeys.settings,
    queryFn: api.getRoutineSettings,
    enabled,
    staleTime: STALE,
  });

export const useTargets = (levelId: string | undefined) =>
  useQuery({
    queryKey: routineKeys.targets(levelId ?? ""),
    queryFn: () => api.getTargets(levelId!),
    enabled: !!levelId,
    staleTime: STALE,
  });

export const useCoverBoard = (onDate: string, enabled = true) =>
  useQuery({
    queryKey: routineKeys.cover(onDate),
    queryFn: () => api.getCoverBoard(onDate),
    enabled,
    staleTime: 10_000,
  });

export const useCoverOptions = (entryId: string | undefined, onDate: string) =>
  useQuery({
    queryKey: routineKeys.coverOptions(entryId ?? "", onDate),
    queryFn: () => api.getCoverOptions(entryId!, onDate),
    enabled: !!entryId,
    staleTime: 5_000,
  });
