// React Query hooks for the result policy (#69). Queries never toast; callers toast.
import { useQuery } from "@tanstack/react-query";
import * as api from "../services/resultPolicyService";

const STALE = 30_000;

export const resultPolicyKeys = {
  all: ["result-policy"] as const,
  /** `instituteId` for the Owner console; none for the school. No year = the opening year. */
  overview: (instituteId?: string, yearId?: string) =>
    [
      "result-policy",
      instituteId ?? "school",
      "overview",
      yearId ?? "open",
    ] as const,
  presets: (instituteId?: string) =>
    ["result-policy", instituteId ?? "school", "presets"] as const,
  classPolicy: (
    instituteId: string | undefined,
    yearId: string,
    levelId: string
  ) =>
    [
      "result-policy",
      instituteId ?? "school",
      "class",
      yearId,
      levelId,
    ] as const,
  library: ["result-policy", "library"] as const,
};

export const usePolicyOverview = (instituteId?: string, yearId?: string) =>
  useQuery({
    queryKey: resultPolicyKeys.overview(instituteId, yearId),
    queryFn: () => api.getPolicyOverview(instituteId, yearId),
    staleTime: STALE,
  });

export const usePolicyPresets = (instituteId?: string) =>
  useQuery({
    queryKey: resultPolicyKeys.presets(instituteId),
    queryFn: () => api.getPolicyPresets(instituteId),
    staleTime: STALE,
  });

export const useClassPolicy = (
  instituteId: string | undefined,
  yearId: string | undefined,
  levelId: string | undefined
) =>
  useQuery({
    queryKey: resultPolicyKeys.classPolicy(
      instituteId,
      yearId ?? "",
      levelId ?? ""
    ),
    queryFn: () => api.getClassPolicy(yearId ?? "", levelId ?? "", instituteId),
    enabled: Boolean(yearId && levelId),
    staleTime: STALE,
  });

export const usePresetLibrary = () =>
  useQuery({
    queryKey: resultPolicyKeys.library,
    queryFn: api.listPresets,
    staleTime: STALE,
  });
