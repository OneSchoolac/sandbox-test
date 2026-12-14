import type {
  ApiClassLevel,
  ApiSection,
} from "@/api/services/schoolService";

/** School order (class, then section), with the class applied for first. */
export function sortSections(
  sections: ApiSection[],
  levels: ApiClassLevel[],
  appliedClass?: string | null
) {
  const level = (section: ApiSection) =>
    levels.find((item) => item.id === section.class_level_id);
  const rank = (section: ApiSection) =>
    level(section)?.name === appliedClass
      ? -1
      : (level(section)?.sort_order ?? Number.MAX_SAFE_INTEGER);
  return [...sections].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)
  );
}

/** Older applications keep the class only in the answers, not the snapshot. */
export function appliedClassOf(row: {
  class_name?: string | null;
  responses: Record<string, unknown>;
}) {
  const name =
    row.class_name ??
    row.responses.applying_for_class ??
    row.responses.selected_class;
  return typeof name === "string" ? name : undefined;
}
