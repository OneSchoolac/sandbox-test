import { z } from "zod";

const dropdownValueSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Label is required"),
  value: z.string().trim().min(1, "Value is required"),
  operation: z.string().optional(),
});

const formFieldSchema = z
  .object({
    id: z.string().optional(),
    label: z.string().min(1, "Label is required"),
    key: z.string().min(1, "Key is required"),
    type: z.enum([
      "text",
      "number",
      "email",
      "tel",
      "date",
      "textarea",
      "select",
      "radio",
      "checkbox",
    ]),
    is_required: z.boolean().default(false),
    is_disabled: z.boolean().default(false),
    default_value: z.string().default(""),
    placeholder: z.string().optional(),
    col: z.number().default(1),
    dropdown_values: z.array(dropdownValueSchema).optional(),
    operation: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (["select", "radio", "checkbox"].includes(data.type)) {
      if (!data.dropdown_values || data.dropdown_values.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "At least one option is required for dropdown, radio, or checkbox fields",
          path: ["dropdown_values"],
        });
        return;
      }
    }
  });

const formSectionSchema = z.object({
  id: z.string().optional(),
  title: z
    .string({ required_error: "Section title is required" })
    .min(1, "Title is required"),
  order: z.number().min(0).default(0),
  fields: z.array(formFieldSchema),
  is_disabled: z.boolean().default(false),
  operation: z.string().optional(),
});

export const admissionFormCreationSchema = z.object({
  title: z.string({ required_error: "Title is required" }),
  target_session_id: z.string().min(1, "Target session ID is required"),
  publish_online: z.boolean().default(false),
  sections: z.array(formSectionSchema),
  id: z.string().optional(),
  operation: z.string().optional(),
});
