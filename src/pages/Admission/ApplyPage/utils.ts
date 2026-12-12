import type { PublicFormItem } from "@/api/services/admissionPublicService";
import { CLASS_FIELD_KEY } from "@/components/FormEngine/answers";
import type { FormSectionDef } from "@/types/formBuilder";

/** Every class with an open form, in form order. One form per class: the
 * server refuses overlapping open forms (ADR 0007). */
export const openClasses = (items: PublicFormItem[]) =>
  items.flatMap((item) =>
    item.classes.map((className) => ({ className, form: item }))
  );

/** The class is chosen before the form opens, so its question is dropped
 * (and sent with the answers instead). Empty sections go too. */
export const withoutClassQuestion = (sections: FormSectionDef[]) =>
  sections
    .map((section) => ({
      ...section,
      fields: section.fields.filter((field) => field.key !== CLASS_FIELD_KEY),
    }))
    .filter((section) => section.fields.length > 0);
