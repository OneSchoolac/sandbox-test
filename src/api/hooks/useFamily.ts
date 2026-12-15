// React Query hooks for the family homes. One request per home (FD-B-08).
import { useQuery } from "@tanstack/react-query";
import * as api from "../services/familyService";

export const familyKeys = {
  all: ["family"] as const,
  home: (membershipId?: string) => ["family", "home", membershipId] as const,
  overview: (membershipId: string | undefined, studentId: string) =>
    ["family", "overview", membershipId, studentId] as const,
};

/** Keyed by membership: switching school or role never shows stale children. */
export const useFamilyHome = (membershipId?: string) =>
  useQuery({
    queryKey: familyKeys.home(membershipId),
    queryFn: api.getFamilyHome,
    staleTime: 60_000,
  });

/** One child's view (guardian) — the student shape. */
export const useStudentOverview = (
  membershipId: string | undefined,
  studentId: string
) =>
  useQuery({
    queryKey: familyKeys.overview(membershipId, studentId),
    queryFn: () => api.getStudentOverview(studentId),
    staleTime: 60_000,
  });
