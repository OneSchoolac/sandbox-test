import type { admissionFormCreationSchema } from "@/pages/Applications/FormListPage/utils";
import type { AdmissionForm } from "@/types/admissionForm";
import type {
  FieldTypeId,
  FormFieldDef,
  FormSectionDef,
} from "@/types/formBuilder";
import type { z } from "zod";
import { fieldTypes, type LegacyFieldType } from "./fieldTypes";
import { createId } from "./utils";

// Bridge between the form-definition model and the current admission API
// (`admissionFormService` / `useAdmissionFormApi`, schema in
// pages/Applications/FormListPage/utils.ts). The API stores a subset of the
// model; anything it can't hold yet is reported in `unsupported`.

type LegacyPayload = z.input<typeof admissionFormCreationSchema>;

const fromLegacyType: Record<LegacyFieldType, FieldTypeId> = {
  text: "text",
  number: "number",
  email: "email",
  tel: "phone",
  date: "date",
  textarea: "longText",
  select: "dropdown",
  radio: "radio",
  checkbox: "checkbox",
};

export type LegacyConversion = {
  payload: LegacyPayload;
  /** Answer keys whose type or settings the API can't store yet. */
  unsupported: string[];
};

export function toLegacyPayload(
  form: { name: string; sections: FormSectionDef[] },
  targetSessionId: string,
  publishOnline = false
): LegacyConversion {
  const unsupported: string[] = [];

  const payload: LegacyPayload = {
    title: form.name,
    target_session_id: targetSessionId,
    publish_online: publishOnline,
    sections: form.sections.map((section, order) => ({
      title: section.title.en,
      order,
      is_disabled: false,
      fields: section.fields.map((field) => {
        const legacyType = fieldTypes[field.type].legacyType;
        if (
          !legacyType ||
          field.label.bn ||
          field.showForClasses?.length ||
          field.showWhen ||
          field.validation
        ) {
          unsupported.push(field.key);
        }
        return {
          label: field.label.en,
          key: field.key,
          type: legacyType ?? "text",
          is_required: field.required,
          is_disabled: false,
          default_value: field.defaultValue ?? "",
          placeholder: field.placeholder?.en,
          col: field.width === "full" ? 1 : 2,
          dropdown_values: field.options?.map((option) => ({
            label: option.label.en,
            value: option.value,
          })),
        };
      }),
    })),
  };

  return { payload, unsupported };
}

/** Admin-created forms from the API → definition sections. */
export function fromLegacyForm(form: AdmissionForm): FormSectionDef[] {
  return [...form.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => ({
      id: section.id || createId("sec"),
      title: { en: section.title },
      fields: section.fields.map(
        (field): FormFieldDef => ({
          id: field.id || createId("fld"),
          key: field.key,
          type:
            fromLegacyType[field.type as LegacyFieldType] ?? ("text" as const),
          label: { en: field.label },
          required: field.is_required,
          width: "half",
          defaultValue: field.default_value || undefined,
          options: field.dropdown_values?.map((option) => ({
            id: createId("opt"),
            value: option.value,
            label: { en: option.label },
          })),
        })
      ),
    }));
}
