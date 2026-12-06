import { countFields } from "@/components/FormEngine/utils";
import type { AdmissionFormDefinition } from "@/types/formBuilder";

export const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : word.endsWith("s") ? `${word}es` : `${word}s`}`;

/** "18 fields · Used by 4 institutes" / "5 fields · Not assigned yet" */
export function formSummary(form: AdmissionFormDefinition) {
  const used = form.assignedInstituteIds.length;
  return `${plural(form.fieldsCount ?? countFields(form), "field")} · ${
    used > 0 ? `Used by ${plural(used, "institute")}` : "Not assigned yet"
  }`;
}
