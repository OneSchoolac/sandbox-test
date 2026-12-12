import type { FormFieldDef, Locale } from "@/types/formBuilder";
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

/** Applicant-facing messages; the form's own `patternMessage` stays as written. */
const MESSAGES = {
  en: {
    required: "Required",
    atLeast: (n: number) => `At least ${n} characters`,
    atMost: (n: number) => `At most ${n} characters`,
    email: "Enter a valid email address",
    mobile: "Enter a Bangladeshi mobile number",
    number: "Enter a number",
    format: "Check the format",
    between: (min: string, max: string) =>
      `Enter a value between ${min} and ${max}`,
    date: "Enter a valid date",
    option: "Choose one of the options",
    chooseOne: "Choose at least one",
    fileSize: (mb: number) => `Must be ${mb} MB or smaller`,
    fileType: "This file type isn’t accepted",
  },
  bn: {
    required: "আবশ্যক",
    atLeast: (n: number) => `কমপক্ষে ${n} অক্ষর`,
    atMost: (n: number) => `সর্বোচ্চ ${n} অক্ষর`,
    email: "সঠিক ইমেইল ঠিকানা লিখুন",
    mobile: "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন",
    number: "একটি সংখ্যা লিখুন",
    format: "ফরম্যাট ঠিক করুন",
    between: (min: string, max: string) => `${min} থেকে ${max} এর মধ্যে লিখুন`,
    date: "সঠিক তারিখ দিন",
    option: "একটি অপশন বেছে নিন",
    chooseOne: "অন্তত একটি বেছে নিন",
    fileSize: (mb: number) => `ফাইল ${mb} MB বা তার কম হতে হবে`,
    fileType: "এই ধরনের ফাইল গ্রহণযোগ্য নয়",
  },
};
type Messages = (typeof MESSAGES)["en"];

function textSchema(field: FormFieldDef, m: Messages) {
  const rules = field.validation ?? {};
  let schema = z.string().trim();
  if (rules.minLength) {
    schema = schema.min(rules.minLength, m.atLeast(rules.minLength));
  }
  if (rules.maxLength) {
    schema = schema.max(rules.maxLength, m.atMost(rules.maxLength));
  }
  if (field.type === "email") schema = schema.email(m.email);
  if (field.type === "phone") {
    schema = schema.regex(MOBILE_PATTERN, m.mobile);
  }
  if (field.type === "number") {
    schema = schema.regex(NUMBER_PATTERN, m.number);
  }
  if (rules.pattern) {
    schema = schema.regex(
      new RegExp(rules.pattern),
      rules.patternMessage ?? m.format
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
      m.between(String(rules.min ?? "−∞"), String(rules.max ?? "∞"))
    );
  }
  if (field.type === "date") {
    refined = schema.refine(
      (value) => !value || !Number.isNaN(Date.parse(value)),
      m.date
    );
  }
  if (field.type === "dropdown" || field.type === "radio") {
    const allowed = new Set(field.options?.map((option) => option.value));
    refined = schema.refine((value) => !value || allowed.has(value), m.option);
  }

  return field.required
    ? z.string().trim().min(1, m.required).pipe(refined)
    : z.literal("").or(refined);
}

function fileSchema(field: FormFieldDef, m: Messages) {
  const { maxSizeMB, accept } = field.validation ?? {};
  return z
    .custom<File | null>((value) => value === null || value instanceof File)
    .refine((value) => !field.required || value instanceof File, m.required)
    .refine(
      (value) => !value || !maxSizeMB || value.size <= maxSizeMB * 1024 * 1024,
      m.fileSize(maxSizeMB ?? 0)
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
      m.fileType
    );
}

/** Zod schema for one field's answer. */
export function fieldSchema(
  field: FormFieldDef,
  locale: Locale = "en"
): z.ZodTypeAny {
  const m = MESSAGES[locale];
  switch (field.type) {
    case "checkbox":
      if (field.multiple) {
        const list = z.array(z.string());
        return field.required ? list.min(1, m.chooseOne) : list;
      }
      return field.required
        ? z.boolean().refine((value) => value, m.required)
        : z.boolean();
    case "photo":
    case "file":
      return fileSchema(field, m);
    default:
      return textSchema(field, m);
  }
}

/** Schema for the given (visible) fields, keyed by answer key. */
export const buildAnswerSchema = (
  fields: FormFieldDef[],
  locale: Locale = "en"
) =>
  z.object(
    Object.fromEntries(
      fields.map((field) => [field.key, fieldSchema(field, locale)])
    )
  );

export function emptyAnswer(field: FormFieldDef): AnswerValue {
  if (field.type === "checkbox") return field.multiple ? [] : false;
  if (field.type === "photo" || field.type === "file") return null;
  return field.defaultValue ?? "";
}

export const defaultAnswers = (fields: FormFieldDef[]): Answers =>
  Object.fromEntries(fields.map((field) => [field.key, emptyAnswer(field)]));
