import {
  useAcademicYears,
  useClassLevels,
  useSchoolMutation,
  useSections,
} from "@/api/hooks/useSchool";
import { copyYearSections, createSection } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { useAuth } from "@/hooks/useAuth";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconCopy } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { missingSections } from "./missingSections";

/**
 * Sections belong to one academic year, so a new year starts with none and
 * nobody can be placed in it. Offers to copy them from an earlier year.
 * Renders nothing when every class already has a section.
 */
export function CopySections({ targetYearId }: { targetYearId: string }) {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const years = useAcademicYears();
  const levels = useClassLevels();
  const sections = useSections(undefined, true);

  const target = years.data?.items.find((year) => year.id === targetYearId);
  const all = sections.data?.items ?? [];
  const { source, missing, isEmpty } = missingSections(
    years.data?.items ?? [],
    all,
    targetYearId
  );

  const copy = useSchoolMutation({
    mutationFn: async () => {
      // An empty year copies in one go, class teachers included (PRD 12 Y6).
      if (isEmpty && source) {
        const result = await copyYearSections(targetYearId, source.id);
        return result.class_teachers;
      }
      // Filling gaps: one at a time; a retry picks up only what is still missing.
      for (const section of missing) {
        await createSection({
          academic_year_id: targetYearId,
          class_level_id: section.class_level_id,
          name: section.name,
          class_teacher_profile_id: null,
        });
      }
    },
    success: (teachers) =>
      teachers
        ? `Sections copied to ${target?.name} with ${teachers} class ${teachers === 1 ? "teacher" : "teachers"}`
        : `Sections copied to ${target?.name}`,
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ["school"] });
      return false;
    },
  });

  if (!target || target.status === "closed" || !source || !missing.length)
    return null;

  const classNames = [
    ...new Set(
      missing.map(
        (section) =>
          levels.data?.items.find(
            (level) => level.id === section.class_level_id
          )?.name ?? "Class"
      )
    ),
  ];

  return (
    <div className={cn("grid gap-2 rounded-lg p-3 text-sm", toneClass.warning)}>
      <p>
        {isEmpty
          ? `${target.name} has no class sections yet, so students can't be placed in it.`
          : `No sections in ${target.name} for ${classNames.join(", ")}.`}
      </p>
      {can("classes_subjects:manage") ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={copy.isPending}
          onClick={() => copy.mutate()}
        >
          <IconCopy />
          {copy.isPending
            ? "Copying…"
            : `Copy ${missing.length} ${missing.length === 1 ? "section" : "sections"} from ${source.name}`}
        </Button>
      ) : (
        <p>Ask an admin to add them in Classes &amp; Subjects.</p>
      )}
    </div>
  );
}
