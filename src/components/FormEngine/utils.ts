import type {
  AdmissionFormDefinition,
  FormFieldDef,
  FormSectionDef,
  Locale,
  LocalizedText,
} from "@/types/formBuilder";

export const createId = (prefix: string) =>
  `${prefix}_${crypto.randomUUID().slice(0, 8)}`;

/** Text in the requested language, falling back to English. */
export const localize = (
  text: LocalizedText | undefined,
  locale: Locale = "en"
) => (text && (locale === "bn" ? text.bn || text.en : text.en)) ?? "";

export const allFields = (sections: FormSectionDef[]) =>
  sections.flatMap((section) => section.fields);

export const countFields = (form: Pick<AdmissionFormDefinition, "sections">) =>
  allFields(form.sections).length;

/** "Father’s name" → "fathers_name", unique among `taken`. */
export function fieldKeyFrom(label: string, taken: Iterable<string>) {
  const base =
    label
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "field";
  const used = new Set(taken);
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

export type FormChanges = { added: number; changed: number; removed: number };

const fingerprint = (field: FormFieldDef) =>
  JSON.stringify({ ...field, id: undefined });

/** What changed since the last publish (Figma 02.04 summary). */
export function diffSections(
  published: FormSectionDef[] | undefined,
  current: FormSectionDef[]
): FormChanges {
  const before = new Map(allFields(published ?? []).map((f) => [f.id, f]));
  const after = allFields(current);
  let added = 0;
  let changed = 0;
  for (const field of after) {
    const previous = before.get(field.id);
    if (!previous) added++;
    else if (fingerprint(previous) !== fingerprint(field)) changed++;
    before.delete(field.id);
  }
  return { added, changed, removed: before.size };
}

export const hasChanges = (changes: FormChanges) =>
  changes.added + changes.changed + changes.removed > 0;

/** Deep copy with fresh ids, for "Copy a form" / "Duplicate form". */
export const cloneSections = (sections: FormSectionDef[]): FormSectionDef[] =>
  sections.map((section) => ({
    ...section,
    id: createId("sec"),
    fields: section.fields.map((field) => ({
      ...field,
      id: createId("fld"),
      options: field.options?.map((option) => ({
        ...option,
        id: createId("opt"),
      })),
    })),
  }));
