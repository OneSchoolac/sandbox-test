import { useSectionRoutine } from "@/api/hooks/useRoutine";
import { useSections } from "@/api/hooks/useSchool";
import { useAuth } from "@/hooks/useAuth";

export type SectionContext = {
  /** "Ebtedayi 2 · Section A" */
  label: string | null;
  year: string | null;
  classLevelId: string | null;
  classTeacher: { id: string; name: string } | null;
  teacherOf: (subjectId: string) => { id: string; name: string } | null;
  /** False while loading or when the viewer can't read the section. */
  ready: boolean;
};

/**
 * Who taught what in the section a result was earned in: the class, year and
 * each subject's teacher (GET /class-sections/{id}/routine carries all three).
 */
export function useSectionContext(sectionId: string | undefined): SectionContext {
  const { can } = useAuth();
  const routine = useSectionRoutine(can("routine:read") ? sectionId : undefined);
  // Every year's sections, already cached by the profile page.
  const sections = useSections(undefined);
  const section = routine.data?.section;
  const subjects = routine.data?.subjects ?? [];
  const classLevelId =
    section?.class_level_id ??
    sections.data?.items.find((item) => item.id === sectionId)?.class_level_id ??
    null;

  return {
    label: section?.label ?? null,
    year: section?.academic_year?.name ?? null,
    classLevelId,
    classTeacher: section?.class_teacher ?? null,
    teacherOf: (subjectId) =>
      subjects.find((subject) => subject.id === subjectId)?.teacher ?? null,
    ready: !!routine.data,
  };
}
