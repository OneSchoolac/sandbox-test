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
  marks: (examId: string, sectionId: string, subjectId: string) => ["assessments", "marks", examId, sectionId, subjectId] as const,
  gradeBands: ["assessments", "grade-bands"] as const,
  results: (examId: string, params: object) => ["assessments", "results", examId, params] as const,
  views: (examId: string, params: object) => ["assessments", "views", examId, params] as const,
  tabulation: (examId: string, classLevelId: string, sectionId: string) => ["assessments", "tabulation", examId, classLevelId, sectionId] as const,
};

export const useTabulation = (examId: string, classLevelId: string | null, sectionId: string) => useQuery({
  queryKey: assessmentKeys.tabulation(examId, classLevelId ?? "none", sectionId),
  queryFn: () => api.getTabulation(examId, classLevelId!, sectionId || undefined),
  enabled: !!classLevelId,
  placeholderData: keepPreviousData,
});

export const useResultViews = (examId: string, params: Parameters<typeof api.getResultViews>[1]) => useQuery({
  queryKey: assessmentKeys.views(examId, params),
  queryFn: () => api.getResultViews(examId, params),
  placeholderData: keepPreviousData,
});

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
export const useMarks = (examId: string | null, sectionId: string | null, subjectId: string | null) => useQuery({
  queryKey: assessmentKeys.marks(examId ?? "none", sectionId ?? "none", subjectId ?? "none"),
  queryFn: () => api.getMarks(examId!, sectionId!, subjectId!),
  enabled: !!examId && !!sectionId && !!subjectId,
});
export const useGradeBands = () => useQuery({
  queryKey: assessmentKeys.gradeBands,
  queryFn: api.getGradeBands,
});
export const usePublishedResults = (examId: string | null, params: Parameters<typeof api.getPublishedResults>[1], enabled: boolean) => useQuery({
  queryKey: assessmentKeys.results(examId ?? "none", params),
  queryFn: () => api.getPublishedResults(examId!, params),
  enabled: !!examId && enabled,
  placeholderData: keepPreviousData,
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
const publishedToast = (data: api.PublishResponse) => {
  const notice = data.notice;
  if (!notice) return "Results published";
  if (!notice.sent) return `Results published. Result SMS not sent: ${notice.message}`;
  return `Results published. ${notice.stats.queued} result message${notice.stats.queued === 1 ? "" : "s"} queued${notice.quota_ok ? "" : " (SMS quota used up; email only)"}`;
};
export const usePublishResults = () => useExamMutation(({ id, notify }: { id: string; notify?: api.PublishNotify }) => api.publishResults(id, notify), publishedToast);
export const usePublishClassResults = () => useExamMutation(({ id, classLevelId, notify }: { id: string; classLevelId: string; notify?: api.PublishNotify }) => api.publishClassResults(id, classLevelId, notify), publishedToast);
export const useSaveMarks = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ examId, sectionId, subjectId, marks }: { examId: string; sectionId: string; subjectId: string; marks: api.MarkInput[] }) =>
      api.putMarks(examId, sectionId, subjectId, marks),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: assessmentKeys.marks(variables.examId, variables.sectionId, variables.subjectId) }),
        client.invalidateQueries({ queryKey: assessmentKeys.progress(variables.examId) }),
        client.invalidateQueries({ queryKey: assessmentKeys.all }),
      ]);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
};
