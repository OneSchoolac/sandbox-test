import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "../errors";
import * as api from "../services/assessmentsService";

export const assessmentKeys = {
  all: ["assessments"] as const,
  list: (params: object) => ["assessments", "list", params] as const,
  detail: (id: string) => ["assessments", "detail", id] as const,
  defaults: (classIds: string[], sectionIds: string[]) => ["assessments", "defaults", { classIds, sectionIds }] as const,
  progress: (id: string) => ["assessments", "progress", id] as const,
};

export const useExams = (params: Parameters<typeof api.listExams>[0]) => useQuery({
  queryKey: assessmentKeys.list(params), queryFn: () => api.listExams(params), placeholderData: keepPreviousData,
});
export const useExam = (id: string | null) => useQuery({
  queryKey: assessmentKeys.detail(id ?? "none"), queryFn: () => api.getExam(id!), enabled: !!id,
});
export const useSubjectDefaults = (classIds: string[], sectionIds: string[], enabled: boolean) => useQuery({
  queryKey: assessmentKeys.defaults(classIds, sectionIds),
  queryFn: () => api.getSubjectDefaults(classIds, sectionIds),
  enabled: enabled && classIds.length > 0 && sectionIds.length > 0,
});
export const useEntryProgress = (id: string | null, enabled: boolean) => useQuery({
  queryKey: assessmentKeys.progress(id ?? "none"), queryFn: () => api.listEntryProgress(id!), enabled: !!id && enabled,
});

function useExamMutation<TVars, TData>(mutationFn: (vars: TVars) => Promise<TData>, success: string | ((data: TData) => string)) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data) => {
      await client.invalidateQueries({ queryKey: assessmentKeys.all });
      toast.success(typeof success === "function" ? success(data) : success);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useCreateExam = () => useExamMutation(api.createExam, "Exam created");
export const useUpdateExamSetup = () => useExamMutation(({ id, body }: { id: string; body: api.ExamCreateInput }) => api.updateExamSetup(id, body), "Exam setup updated");
export const usePatchExam = () => useExamMutation(({ id, body }: { id: string; body: Parameters<typeof api.patchExam>[1] }) => api.patchExam(id, body), "Exam updated");
export const useDeleteExam = () => useExamMutation(api.deleteExam, "Exam deleted");
export const useDuplicateExam = () => useExamMutation(({ id, academicYearId }: { id: string; academicYearId: string }) => api.duplicateExam(id, academicYearId), (data) => {
  const skipped = data.skipped.class_levels.length + data.skipped.subjects.length;
  return skipped ? `Exam duplicated with ${skipped} skipped item${skipped === 1 ? "" : "s"}` : "Exam duplicated as a draft";
});
export const useOpenMarksEntry = () => useExamMutation(api.openMarksEntry, "Marks entry opened");
export const useRemindTeachers = () => useExamMutation(api.remindTeachers, (data) => `${data.message_count} reminder message${data.message_count === 1 ? "" : "s"} queued`);
export const usePublishResults = () => useExamMutation(api.publishResults, "Results published");
