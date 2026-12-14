import type {
  ApiStudentSlot,
  ApiStudentSubject,
} from "@/api/services/schoolService";

export type OptionUnit = { key: string; label: string; ids: string[] };

/** A choice's options as picks: papers sharing a pair key are one pick
 * ("Biology 1st Paper" + "2nd Paper" → "Biology (2 papers)"). */
export function optionUnits(slot: ApiStudentSlot): OptionUnit[] {
  const units = new Map<string, OptionUnit>();
  for (const o of slot.options) {
    const key = o.pair_key ? `pair:${o.pair_key}` : o.subject_id;
    const unit = units.get(key);
    if (unit) unit.ids.push(o.subject_id);
    else units.set(key, { key, label: o.name_en, ids: [o.subject_id] });
  }
  for (const unit of units.values()) {
    if (unit.ids.length > 1)
      unit.label = `${unit.label.replace(/ 1st Paper$/, "")} (${unit.ids.length} papers)`;
  }
  return [...units.values()];
}

const SOURCES: Record<ApiStudentSubject["source"], string> = {
  plan: "Class plan",
  admission: "From admission",
  office: "Set by office",
  promotion: "Kept from last year",
};

export const sourceLabel = (source: ApiStudentSubject["source"]) =>
  SOURCES[source];
