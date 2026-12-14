import { countFields } from "@/components/FormEngine/utils";
import type { Tone } from "@/lib/tones";
import type {
  AdmissionFormDefinition,
  FormAssignment,
} from "@/types/formBuilder";

export const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : word.endsWith("s") ? `${word}es` : `${word}s`}`;

/** "18 fields · Used by 4 institutes" / "5 fields · Not assigned yet" */
export function formSummary(form: AdmissionFormDefinition) {
  const used = form.assignedInstituteIds.length;
  return `${plural(form.fieldsCount ?? countFields(form), "field")} · ${
    used > 0 ? `Used by ${plural(used, "institute")}` : "Not assigned yet"
  }`;
}

/**
 * How an institute uses the form: open for applications (and for which
 * classes), assigned but closed, or assigned with no classes picked yet.
 */
export function assignmentStatus(item: FormAssignment | undefined): {
  label: string;
  tone: Tone;
  detail?: string;
} {
  if (!item) return { label: "Not assigned", tone: "neutral" };
  const detail = item.classes.length ? item.classes.join(", ") : undefined;
  if (!item.classes.length)
    return { label: "No classes yet", tone: "warning", detail };
  return item.isOpen
    ? { label: "Open", tone: "success", detail }
    : { label: "Closed", tone: "neutral", detail };
}
