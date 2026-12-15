import { fill } from "@/i18n/strings";
import type {
  SubjectChoiceForm,
  SubjectChoices,
} from "@/api/services/admissionPublicService";
import { ChipGroup } from "@/components/ChipGroup";
import {
  askedSlots,
  chosenKeys,
  forGroup,
  optionKey,
  slotOptions,
  withSlotKeys,
} from "./subjectChoices";

export type SubjectChoicesCopy = {
  group: string;
  groupHint: string;
  pickOne: string;
  /** "Choose up to {{count}}." */
  pickUpTo: string;
  optional: string;
  religionNote: string;
  fourthNote: string;
  chooseGroupFirst: string;
};

type Props = {
  plan: SubjectChoiceForm;
  value: SubjectChoices;
  onChange: (value: SubjectChoices) => void;
  errors?: Record<string, string>;
  copy: SubjectChoicesCopy;
};

/** Group and choice subjects of one class (PRD 11 step 3). Religion subjects
 * are not asked: they follow the student's religion. */
export function SubjectChoicesFields({
  plan,
  value,
  onChange,
  errors = {},
  copy,
}: Props) {
  const { group, picks } = value;
  const needsGroup = plan.groups.length > 0;
  const slots = needsGroup && !group ? [] : askedSlots(plan, group);
  const hasReligion = plan.slots.some((slot) => slot.kind === "religion");
  return (
    <div className="grid gap-5">
      {needsGroup && (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-semibold">{copy.group}</legend>
          <p className="text-muted-foreground text-xs">{copy.groupHint}</p>
          <ChipGroup
            type="single"
            aria-label={copy.group}
            value={group ?? ""}
            onValueChange={(next) =>
              next &&
              onChange({ group: next, picks: forGroup(plan, next, picks) })
            }
            options={plan.groups.map((g) => ({ value: g, label: g }))}
          />
          {errors.subject_group && (
            <p className="text-destructive text-xs">{errors.subject_group}</p>
          )}
        </fieldset>
      )}
      {needsGroup && !group && (
        <p className="text-muted-foreground text-sm">{copy.chooseGroupFirst}</p>
      )}
      {slots.map((slot) => {
        const options = slotOptions(slot, group);
        const keys = chosenKeys(slot, group, picks);
        const set = (next: string[]) =>
          onChange({ group, picks: withSlotKeys(slot, group, picks, next) });
        const chips = options.map((option) => ({
          value: optionKey(option),
          label: option.label,
        }));
        const error = errors[`slot:${slot.id}`];
        return (
          <fieldset key={slot.id} className="grid gap-2">
            <legend className="text-sm font-semibold">
              {slot.name}
              {slot.min_picks === 0 && (
                <span className="text-muted-foreground font-normal">
                  {" "}
                  · {copy.optional}
                </span>
              )}
            </legend>
            <p className="text-muted-foreground text-xs">
              {slot.max_picks === 1
                ? copy.pickOne
                : fill(copy.pickUpTo, { count: slot.max_picks })}
              {slot.kind === "fourth" && ` ${copy.fourthNote}`}
            </p>
            {slot.max_picks === 1 ? (
              <ChipGroup
                type="single"
                aria-label={slot.name}
                value={keys[0] ?? ""}
                onValueChange={(next) => set(next ? [next] : [])}
                options={chips}
              />
            ) : (
              <ChipGroup
                type="multiple"
                aria-label={slot.name}
                value={keys}
                onValueChange={(next) => set(next.slice(0, slot.max_picks))}
                options={chips}
              />
            )}
            {error && <p className="text-destructive text-xs">{error}</p>}
          </fieldset>
        );
      })}
      {hasReligion && (
        <p className="text-muted-foreground text-xs">{copy.religionNote}</p>
      )}
    </div>
  );
}
