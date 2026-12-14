import type {
  ApiAcademicYear,
  ApiSection,
} from "@/api/services/schoolService";

/**
 * Sections to copy into `targetYearId`: those of classes that have none there,
 * taken from the latest earlier year that has sections.
 */
export function missingSections(
  years: ApiAcademicYear[],
  sections: ApiSection[],
  targetYearId: string
) {
  const target = years.find((year) => year.id === targetYearId);
  const inTarget = sections.filter(
    (section) => section.academic_year_id === targetYearId
  );
  const source = target
    ? years
        .filter(
          (year) =>
            year.starts_on < target.starts_on &&
            sections.some((section) => section.academic_year_id === year.id)
        )
        .sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0]
    : undefined;
  const covered = new Set(inTarget.map((section) => section.class_level_id));
  return {
    source,
    missing: sections.filter(
      (section) =>
        section.academic_year_id === source?.id &&
        !covered.has(section.class_level_id)
    ),
    isEmpty: !inTarget.length,
  };
}
