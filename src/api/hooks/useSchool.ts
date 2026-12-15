// React Query hooks for the institute school domain (academic setup, subjects,
// students). Same rules as usePlatform: queries never toast; mutations toast
// success and failure.
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "../errors";
import { useMe } from "./useMe";
import * as api from "../services/schoolService";

export const schoolKeys = {
  all: ["school"] as const,
  years: ["school", "years"] as const,
  departments: ["school", "departments"] as const,
  classLevels: ["school", "class-levels"] as const,
  classLevelSubjects: (id: string) =>
    ["school", "class-levels", id, "subjects"] as const,
  subjectPlan: (id: string) =>
    ["school", "class-levels", id, "subject-plan"] as const,
  studentSubjects: (id: string, enrollmentId?: string) =>
    ["school", "students", "detail", id, "subjects", enrollmentId ?? "current"] as const,
  sections: (yearId: string | undefined) =>
    ["school", "sections", yearId ?? "all"] as const,
  subjects: ["school", "subjects"] as const,
  directory: ["school", "subjects", "directory"] as const,
  teachers: ["school", "teachers"] as const,
  teacherList: (params: api.TeacherListParams) =>
    ["school", "teachers", "list", params] as const,
  teacher: (id: string) => ["school", "teachers", "detail", id] as const,
  myTeacherProfile: ["school", "teachers", "me"] as const,
  teacherAssignments: (id: string) =>
    ["school", "teachers", "detail", id, "assignments"] as const,
  resultsEntry: (id: string) =>
    ["school", "teachers", "detail", id, "results-entry"] as const,
  dashboard: ["school", "dashboard"] as const,
  teachingOverview: (membershipId?: string) =>
    ["school", "teaching-overview", membershipId] as const,
  students: ["school", "students"] as const,
  numberGuidance: (sectionId?: string) =>
    ["school", "number-guidance", sectionId ?? "all"] as const,
  studentList: (params: api.StudentListParams) =>
    ["school", "students", "list", params] as const,
  student: (id: string) => ["school", "students", "detail", id] as const,
  results: (id: string) =>
    ["school", "students", "detail", id, "results"] as const,
  studentNotes: (id: string) =>
    ["school", "students", "detail", id, "notes"] as const,
  studentDocuments: (id: string) =>
    ["school", "students", "detail", id, "documents"] as const,
  account: (membershipId: string) =>
    ["school", "account", membershipId] as const,
  yearEnd: (yearId: string) => ["school", "year-end", yearId] as const,
  yearEndSection: (yearId: string, sectionId: string) =>
    ["school", "year-end", yearId, sectionId] as const,
};

const STALE = 30_000;

type MutationOptions<TVars, TData> = {
  mutationFn: (vars: TVars) => Promise<TData>;
  /** Toast on success; return null to stay quiet. */
  success?: (data: TData, vars: TVars) => string | null;
  /** Query keys to refetch after success (prefix match). Defaults to everything school. */
  invalidate?: QueryKey[];
  /** Return true when the error is handled (e.g. shown on form fields). */
  onError?: (err: unknown, vars: TVars) => boolean | void;
  onSuccess?: (data: TData, vars: TVars) => void;
};

export function useSchoolMutation<TVars = void, TData = unknown>(
  options: MutationOptions<TVars, TData>
) {
  const queryClient = useQueryClient();
  return useMutation<TData, unknown, TVars>({
    mutationFn: options.mutationFn,
    onSuccess: async (data, vars) => {
      const keys = options.invalidate ?? [schoolKeys.all];
      await Promise.all(
        keys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      );
      const message = options.success?.(data, vars);
      if (message) toast.success(message);
      options.onSuccess?.(data, vars);
    },
    onError: (err, vars) => {
      if (options.onError?.(err, vars)) return;
      toast.error(errorMessage(err));
    },
  });
}

// ---------------------------------------------------------------- queries

export const useAcademicYears = () =>
  useQuery({
    queryKey: schoolKeys.years,
    queryFn: api.listAcademicYears,
    staleTime: STALE,
  });

export const useNumberGuidance = (sectionId?: string, enabled = true) =>
  useQuery({
    queryKey: schoolKeys.numberGuidance(sectionId),
    queryFn: () => api.getNumberGuidance(sectionId),
    enabled,
    staleTime: STALE,
  });

/** The year marked current; undefined while loading or when none is set. */
export function useCurrentYear() {
  const query = useAcademicYears();
  return { query, year: query.data?.items.find((year) => year.is_current) };
}

export const useDepartments = () =>
  useQuery({
    queryKey: schoolKeys.departments,
    queryFn: api.listDepartments,
    staleTime: STALE,
  });

export const useClassLevels = () =>
  useQuery({
    queryKey: schoolKeys.classLevels,
    queryFn: api.listClassLevels,
    staleTime: STALE,
  });

/** Sections of one academic year; pass no year to get every year's sections. */
export const useSections = (yearId: string | undefined, enabled = true) =>
  useQuery({
    queryKey: schoolKeys.sections(yearId),
    queryFn: () => api.listSections(yearId),
    enabled,
    staleTime: STALE,
  });

/** The subjects a class teaches (what its sections inherit). */
export const useClassLevelSubjects = (classLevelId: string) =>
  useQuery({
    queryKey: schoolKeys.classLevelSubjects(classLevelId),
    queryFn: () => api.listClassLevelSubjects(classLevelId),
    staleTime: STALE,
  });

/** The class's subject plan: compulsory, group and choice subjects (PRD 11). */
export const useSubjectPlan = (classLevelId: string) =>
  useQuery({
    queryKey: schoolKeys.subjectPlan(classLevelId),
    queryFn: () => api.getSubjectPlan(classLevelId),
    staleTime: STALE,
  });

/** A student's subject list for one enrolment (the current one by default). */
export const useStudentSubjects = (studentId: string, enrollmentId?: string) =>
  useQuery({
    queryKey: schoolKeys.studentSubjects(studentId, enrollmentId),
    queryFn: () => api.getStudentSubjects(studentId, enrollmentId),
    staleTime: STALE,
  });

export const useInstituteSubjects = () =>
  useQuery({
    queryKey: schoolKeys.subjects,
    queryFn: api.listInstituteSubjects,
    staleTime: STALE,
  });

export const useSubjectDirectory = (enabled = true) =>
  useQuery({
    queryKey: schoolKeys.directory,
    queryFn: api.listSubjectDirectory,
    enabled,
    staleTime: 5 * 60_000,
  });

export const useTeachers = (params: api.TeacherListParams, enabled = true) =>
  useQuery({
    queryKey: schoolKeys.teacherList(params),
    queryFn: () => api.listTeachers(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: STALE,
  });

/** Active teachers (≤ 100), for heads of department and class teachers. */
export const useActiveTeachers = (enabled = true) =>
  useTeachers({ status: "active", page_size: 100 }, enabled);

export const useTeacher = (id: string) =>
  useQuery({
    queryKey: schoolKeys.teacher(id),
    queryFn: () => api.getTeacher(id),
    staleTime: STALE,
  });

export const useMyTeacherProfile = () =>
  useQuery({
    queryKey: schoolKeys.myTeacherProfile,
    queryFn: api.getMyTeacherProfile,
    staleTime: STALE,
    retry: false,
  });

export const useTeacherResultsEntry = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: schoolKeys.resultsEntry(id),
    queryFn: () => api.getTeacherResultsEntry(id),
    enabled,
    staleTime: STALE,
  });

/** Assignments for each listed teacher (the list rows don't carry them). */
export function useAssignmentsFor(teacherIds: string[]) {
  const results = useQueries({
    queries: teacherIds.map((id) => ({
      queryKey: schoolKeys.teacherAssignments(id),
      queryFn: () => api.listTeacherAssignments(id),
      staleTime: STALE,
    })),
  });
  const byTeacher = new Map<string, api.ApiTeacherAssignment[]>();
  teacherIds.forEach((id, index) => {
    const items = results[index]?.data?.items;
    if (items) byTeacher.set(id, items);
  });
  return byTeacher;
}

export const useDashboardSummary = (enabled: boolean) =>
  useQuery({
    queryKey: schoolKeys.dashboard,
    queryFn: api.getDashboardSummary,
    enabled,
    staleTime: STALE,
  });

export const useTeachingOverview = (enabled = true) => {
  const { data: me } = useMe();
  return useQuery({
    queryKey: schoolKeys.teachingOverview(me?.active_membership_id),
    queryFn: api.getTeachingOverview,
    enabled: enabled && !!me?.active_membership_id,
    staleTime: STALE,
  });
};

export const useStudents = (params: api.StudentListParams, enabled = true) =>
  useQuery({
    queryKey: schoolKeys.studentList(params),
    queryFn: () => api.listStudents(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: STALE,
  });

/** Enrolled head count per section, from the sections list (any year). */
export function useSectionHeadcounts(sectionIds: string[]) {
  const sections = useSections(undefined, sectionIds.length > 0);
  const counts = new Map<string, number>();
  const wanted = new Set(sectionIds);
  for (const section of sections.data?.items ?? []) {
    if (wanted.has(section.id)) counts.set(section.id, section.student_count);
  }
  return { counts, isPending: sections.isPending };
}

export const useStudent = (id: string) =>
  useQuery({
    queryKey: schoolKeys.student(id),
    queryFn: () => api.getStudent(id),
    staleTime: STALE,
  });

export const useStudentResults = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: schoolKeys.results(id),
    queryFn: () => api.listStudentResults(id),
    enabled,
    staleTime: STALE,
  });

export const useStudentNotes = (id: string, enabled = true) =>
  useQuery({
    queryKey: schoolKeys.studentNotes(id),
    queryFn: () => api.listStudentNotes(id),
    enabled,
    staleTime: STALE,
  });

export const useAddStudentNote = () =>
  useSchoolMutation<
    { studentId: string; body: string; visibleToGuardians?: boolean },
    api.ApiStudentNote
  >({
    mutationFn: ({ studentId, body, visibleToGuardians }) =>
      api.createStudentNote(studentId, body, visibleToGuardians),
    invalidate: [schoolKeys.students],
    success: () => "Note added",
  });

export const useStudentDocuments = (id: string) =>
  useQuery({
    queryKey: schoolKeys.studentDocuments(id),
    queryFn: () => api.listStudentDocuments(id),
    staleTime: STALE,
  });

export const useAddStudentDocument = (studentId: string) =>
  useSchoolMutation<File, api.ApiStudentDocument>({
    mutationFn: async (file) => {
      const uploaded = await api.uploadStudentFile(file, "student_document");
      return api.attachStudentDocument(studentId, uploaded.id, file.name);
    },
    invalidate: [schoolKeys.studentDocuments(studentId)],
    success: (_, file) => `${file.name} uploaded`,
  });

export const usePreviewStudentPromotions = () =>
  useSchoolMutation<api.PromotionBatchBody, api.PromotionPreview>({
    mutationFn: api.previewStudentPromotions,
    invalidate: [],
  });

export const useApplyStudentPromotions = () =>
  useSchoolMutation<
    api.PromotionBatchBody & { idempotency_key: string },
    api.PromotionResult
  >({
    mutationFn: api.applyStudentPromotions,
    invalidate: [schoolKeys.all],
    success: (result) => `${result.promoted} students promoted`,
  });

export const useYearEnd = (yearId: string | undefined) =>
  useQuery({
    queryKey: schoolKeys.yearEnd(yearId ?? ""),
    queryFn: () => api.getYearEnd(yearId ?? ""),
    enabled: !!yearId,
  });

export const useYearEndSection = (yearId: string | undefined, sectionId: string | undefined) =>
  useQuery({
    queryKey: schoolKeys.yearEndSection(yearId ?? "", sectionId ?? ""),
    queryFn: () => api.getYearEndSection(yearId ?? "", sectionId ?? ""),
    enabled: !!yearId && !!sectionId,
  });

/** A login account by membership id (e.g. a student's), from `/users/{id}`. */
export const useAccount = (membershipId: string | null | undefined) =>
  useQuery({
    queryKey: schoolKeys.account(membershipId ?? ""),
    queryFn: () => api.getAccount(membershipId as string),
    enabled: !!membershipId,
    staleTime: STALE,
  });

export const useSectionSubjects = (sectionId: string) =>
  useQuery({
    queryKey: ["school", "sections", "subjects", sectionId],
    queryFn: () => api.listSectionSubjects(sectionId),
    enabled: !!sectionId,
    staleTime: STALE,
  });

export const useClassTeacherHistory = (id: string) =>
  useQuery({
    queryKey: ["school", "teachers", "detail", id, "class-teacher-history"],
    queryFn: () => api.getClassTeacherHistory(id),
    staleTime: STALE,
  });

export const useTeacherPassRates = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["school", "teachers", "detail", id, "pass-rates"],
    queryFn: () => api.getTeacherPassRates(id),
    enabled,
    staleTime: STALE,
  });

export const useTeacherLoginHistory = (id: string, days: number) =>
  useQuery({
    queryKey: ["school", "teachers", "detail", id, "logins", days],
    queryFn: () => api.getTeacherLoginHistory(id, days),
    staleTime: STALE,
  });
