// How sections read in the UI. A class taught without sections keeps one
// stored section named DEFAULT_SECTION_NAME, which is never shown.

/** Stored name of the one section of a class without sections (reserved). */
export const DEFAULT_SECTION_NAME = "All";

/** Whether a section is the hidden one of a class without sections. */
export function isHiddenSection(
  name: string | null | undefined,
  usesSections?: boolean
) {
  if (usesSections !== undefined) return !usesSections;
  return name?.trim().toLowerCase() === DEFAULT_SECTION_NAME.toLowerCase();
}

/**
 * A section on its own: "Section B" for a letter, the name itself otherwise
 * ("Boys"), and null for a class without sections.
 */
export function sectionLabel(
  name: string | null | undefined,
  usesSections?: boolean
) {
  if (!name || isHiddenSection(name, usesSections)) return null;
  return /^[A-Z]$/i.test(name) ? `Section ${name}` : name;
}

/** "Class 9" + "B" → "Class 9 B"; a class without sections is just "Class 11". */
export function placeName(
  levelName: string | null | undefined,
  sectionName: string | null | undefined,
  usesSections?: boolean
) {
  const level = levelName ?? "";
  if (!sectionName || isHiddenSection(sectionName, usesSections)) return level;
  return level ? `${level} ${sectionName}` : sectionName;
}

/** "2 sections" / "1 section"; "Whole class" when the only one is hidden. */
export function sectionCount(names: string[]) {
  const visible = names.filter((name) => !isHiddenSection(name)).length;
  if (!visible) return "Whole class";
  return `${visible} ${visible === 1 ? "section" : "sections"}`;
}
