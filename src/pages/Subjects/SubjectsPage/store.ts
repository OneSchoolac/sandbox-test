import { useMemo } from "react";
import {
  platformKeys,
  usePlatformMutation,
  useSubjectsQuery,
} from "@/api/hooks/usePlatform";
import { queryClient } from "@/api/queryClient";
import * as api from "@/api/services/platformService";
import type { Subject } from "./type";

// Subjects directory API behind the names the mock store had
// (docs/db-design/04). CSV import is out of scope (docs/adr/0001).

export const toSubject = (item: api.ApiSubject): Subject => ({
  id: item.id,
  code: item.code,
  name: item.name,
  nameBn: item.name_bn,
  level: item.level,
  group: item.group,
  type: item.type,
  curriculum: item.curriculum,
  fullMarks: item.full_marks,
  passMark: item.pass_mark,
  practicalMarks: item.practical_marks,
  usedBy: item.used_by,
});

export const toBody = (subject: Subject): api.SubjectBody => ({
  code: subject.code,
  name: subject.name,
  name_bn: subject.nameBn,
  level: subject.level,
  group: subject.group,
  type: subject.type,
  curriculum: subject.curriculum,
  full_marks: subject.fullMarks,
  pass_mark: subject.passMark,
  practical_marks: subject.practicalMarks,
});

export function useSubjectsState() {
  const query = useSubjectsQuery();
  const subjects = useMemo(
    () => (query.data?.items ?? []).map(toSubject),
    [query.data]
  );
  return { query, subjects };
}

export const useSubjects = () => useSubjectsState().subjects;

/** Last loaded list, outside React (CSV parsing, topbar search). */
export const getSubjectsSnapshot = (): Subject[] =>
  (
    queryClient.getQueryData<Awaited<ReturnType<typeof api.listSubjects>>>(
      platformKeys.subjects
    )?.items ?? []
  ).map(toSubject);

/** Fast client-side hint; the API is the real check (409 subject_code_taken). */
export const isCodeTaken = (code: string, subjects = getSubjectsSnapshot()) =>
  subjects.some((subject) => subject.code.toLowerCase() === code.toLowerCase());

export const useAddSubject = () =>
  usePlatformMutation({
    mutationFn: (subject: Subject) => api.createSubject(toBody(subject)),
    invalidate: () => [platformKeys.subjects],
    success: (created) =>
      created.similar_code
        ? `${created.name} added. Note: ${created.similar_code} has the same name, level and group.`
        : `${created.name} added`,
  });

export const useUpdateSubject = (id: string) =>
  usePlatformMutation({
    mutationFn: (subject: Subject) => api.updateSubject(id, toBody(subject)),
    invalidate: () => [platformKeys.subjects],
    success: (saved) => `${saved.name} saved`,
  });

export const useRemoveSubject = () =>
  usePlatformMutation({
    mutationFn: (subject: Subject) => api.deleteSubject(subject.id!),
    invalidate: () => [platformKeys.subjects],
    success: (_, subject) => `${subject.name} removed`,
  });
