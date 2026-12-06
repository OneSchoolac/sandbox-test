import type { FormFieldDef } from "@/types/formBuilder";
import { z } from "zod";

export type AnswerValue = string | string[] | boolean | File | null;
export type Answers = Record<string, AnswerValue>;

/** Who the form is shown for, e.g. the class the applicant applies to. */
export type RenderContext = { applyingClass?: string };

/** Answer key of the standard "Applying for class" field. */
export const CLASS_FIELD_KEY = "applying_for_class";

const MOBILE_PATTERN = /^(\+?880)?\s?0?1\d{3}-?\d{6}$/;
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

export function isFieldVisible(
  field: FormFieldDef,
  answers: Answers,
  context: RenderContext = {}
) {
  const classAnswer = answers[CLASS_FIELD_KEY];
  const applyingClass =
    context.applyingClass ??
    (typeof classAnswer === "string" ? classAnswer : "");
  if (
    field.showForClasses?.length &&
    applyingClass &&
    !field.showForClasses.includes(applyingClass)
  ) {
    return false;
  }

  const condition = field.showWhen;
  if (!condition) return true;
  const raw = answers[condition.fieldKey];
  const answer = Array.isArray(raw) ? raw : typeof raw === "string" ? raw : "";
  const expected = condition.value;

  switch (condition.operator) {
    case "equals":
      return answer === expected;
    case "notEquals":
      return answer !== expected;
    case "in":
      return (
        Array.isArray(expected) &&
        (Array.isArray(answer)
          ? answer.some((value) => expected.includes(value))
          : expected.includes(answer))
      );
    case "notEmpty":
      return answer.length > 0;
  }
}

const REQUIRED = "Required";

function textSchema(field: FormFieldDef) {
  const rules = field.validation ?? {};
  let schema = z.string().trim();
  if (rules.minLength) {
    schema = schema.min(
      rules.minLength,
      `At least ${rules.minLength} characters`
    );
  }
  if (rules.maxLength) {
    schema = schema.max(
      rules.maxLength,
      `At most ${rules.maxLength} characters`
    );
  }
  if (field.type === "email")
    schema = schema.email("Enter a valid email address");
  if (field.type === "phone") {
    schema = schema.regex(MOBILE_PATTERN, "Enter a Bangladeshi mobile number");
  }
  if (field.type === "number") {
    schema = schema.regex(NUMBER_PATTERN, "Enter a number");
  }
  if (rules.pattern) {
    schema = schema.regex(
      new RegExp(rules.pattern),
      rules.patternMessage ?? "Check the format"
    );
  }

  let refined: z.ZodTypeAny = schema;
  if (
    field.type === "number" &&
    (rules.min !== undefined || rules.max !== undefined)
  ) {
    refined = schema.refine(
      (value) => {
        const n = Number(value);
        return (
          (rules.min === undefined || n >= rules.min) &&
          (rules.max === undefined || n <= rules.max)
        );
      },
      `Enter a value between ${rules.min ?? "−∞"} and ${rules.max ?? "∞"}`
    );
  }
  if (field.type === "date") {
    refined = schema.refine(
      (value) => !value || !Number.isNaN(Date.parse(value)),
      "Enter a valid date"
    );
  }
  if (field.type === "dropdown" || field.type === "radio") {
    const allowed = new Set(field.options?.map((option) => option.value));
    refined = schema.refine(
      (value) => !value || allowed.has(value),
      "Choose one of the options"
    );
  }

  return field.required
    ? z.string().trim().min(1, REQUIRED).pipe(refined)
    : z.literal("").or(refined);
}

function fileSchema(field: FormFieldDef) {
  const { maxSizeMB, accept } = field.validation ?? {};
  return z
    .custom<File | null>((value) => value === null || value instanceof File)
    .refine((value) => !field.required || value instanceof File, REQUIRED)
    .refine(
      (value) => !value || !maxSizeMB || value.size <= maxSizeMB * 1024 * 1024,
      `Must be ${maxSizeMB} MB or smaller`
    )
    .refine(
      (value) =>
        !value ||
        !accept?.length ||
        accept.some((type) =>
          type.startsWith(".")
            ? value.name.toLowerCase().endsWith(type)
            : value.type === type ||
              (type.endsWith("/*") && value.type.startsWith(type.slice(0, -1)))
        ),
      "This file type isn’t accepted"
    );
}

/** Zod schema for one field's answer. */
export function fieldSchema(field: FormFieldDef): z.ZodTypeAny {
  switch (field.type) {
    case "checkbox":
      if (field.multiple) {
        const list = z.array(z.string());
        return field.required ? list.min(1, "Choose at least one") : list;
      }
      return field.required
        ? z.boolean().refine((value) => value, REQUIRED)
        : z.boolean();
    case "photo":
    case "file":
      return fileSchema(field);
    default:
      return textSchema(field);
  }
}

/** Schema for the given (visible) fields, keyed by answer key. */
export const buildAnswerSchema = (fields: FormFieldDef[]) =>
  z.object(
    Object.fromEntries(fields.map((field) => [field.key, fieldSchema(field)]))
  );

export function emptyAnswer(field: FormFieldDef): AnswerValue {
  if (field.type === "checkbox") return field.multiple ? [] : false;
  if (field.type === "photo" || field.type === "file") return null;
  return field.defaultValue ?? "";
}

export const defaultAnswers = (fields: FormFieldDef[]): Answers =>
  Object.fromEntries(fields.map((field) => [field.key, emptyAnswer(field)]));
