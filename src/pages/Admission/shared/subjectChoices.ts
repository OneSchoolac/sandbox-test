import i18n from "@/i18n";
import { fill } from "@/i18n/strings";
import type {
  ChoiceOption,
  ChoiceSlot,
  SubjectChoiceForm,
  SubjectChoices,
} from "@/api/services/admissionPublicService";

// Subject choices on admission (PRD 11 step 3): pure helpers shared by the
// public apply page and the office's application page.

export const optionKey = (option: ChoiceOption) => option.subject_ids.join(",");

const fold = (value: string) => value.trim().toLowerCase();

/** The plan's spelling of a group answer ("science" → "Science"). */
export function matchGroup(plan: SubjectChoiceForm, value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;
  const wanted = fold(value);
  return (
    plan.groups.find(
      (group) =>
        fold(group) === wanted ||
        (wanted === "business studies" && fold(group) === "business")
    ) ?? null
  );
}

export const slotApplies = (slot: ChoiceSlot, group: string | null) =>
  slot.group === null || slot.group === group;

export const slotOptions = (slot: ChoiceSlot, group: string | null) =>
  slot.options.filter(
    (option) =>
      option.groups.length === 0 ||
      (group !== null && option.groups.includes(group))
  );

/** Slots the family answers: religion follows the religion answer. */
export const askedSlots = (plan: SubjectChoiceForm, group: string | null) =>
  plan.slots.filter(
    (slot) =>
      slot.kind !== "religion" &&
      slotApplies(slot, group) &&
      slotOptions(slot, group).length > 0
  );

/** Option keys chosen in a slot. */
export function chosenKeys(
  slot: ChoiceSlot,
  group: string | null,
  picks: SubjectChoices["picks"]
) {
  const ids = new Set(picks[slot.id] ?? []);
  return slotOptions(slot, group)
    .filter((option) => option.subject_ids.some((id) => ids.has(id)))
    .map(optionKey);
}

/** Picks with one slot's chosen options replaced (both papers of a pair). */
export function withSlotKeys(
  slot: ChoiceSlot,
  group: string | null,
  picks: SubjectChoices["picks"],
  keys: string[]
) {
  const ids = slotOptions(slot, group)
    .filter((option) => keys.includes(optionKey(option)))
    .flatMap((option) => option.subject_ids);
  return { ...picks, [slot.id]: ids };
}

/** Drop picks a group change made invalid. */
export function forGroup(
  plan: SubjectChoiceForm,
  group: string | null,
  picks: SubjectChoices["picks"]
) {
  const out: SubjectChoices["picks"] = {};
  for (const slot of plan.slots) {
    if (!slotApplies(slot, group) || !picks[slot.id]) continue;
    const keys = chosenKeys(slot, group, picks);
    if (keys.length)
      out[slot.id] = withSlotKeys(slot, group, picks, keys)[slot.id];
  }
  return out;
}

export type ChoiceCopy = {
  chooseGroup: string;
  /** "Choose at least {{count}}." */
  chooseAtLeast: string;
};

/** Field errors keyed like the server's (`subject_group`, `slot:<id>`). */
export function choiceProblems(
  plan: SubjectChoiceForm,
  choices: SubjectChoices,
  copy: ChoiceCopy
) {
  const out: Record<string, string> = {};
  if (plan.groups.length && !choices.group)
    out.subject_group = copy.chooseGroup;
  if (plan.groups.length && !choices.group) return out;
  for (const slot of askedSlots(plan, choices.group)) {
    const n = chosenKeys(slot, choices.group, choices.picks).length;
    if (n < slot.min_picks)
      out[`slot:${slot.id}`] =
        slot.min_picks === slot.max_picks
          ? i18n.t("apply.subjects.chooseN", {
              ns: "admission",
              count: slot.min_picks,
            })
          : fill(copy.chooseAtLeast, { count: slot.min_picks });
  }
  return out;
}

/** Whether a plan asks the family anything. */
export const asksAnything = (plan: SubjectChoiceForm | undefined) =>
  !!plan &&
  (plan.groups.length > 0 ||
    plan.slots.some((slot) => slot.kind !== "religion"));
