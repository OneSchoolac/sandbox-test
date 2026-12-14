import { DEFAULT_SECTION_NAME } from "@/utils/sections";
import { z } from "zod";

/** Section names of one class: 1–60 characters, no repeats, not the reserved name. */
export const sectionNamesSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Enter a section name")
      .max(60, "At most 60 characters")
  )
  .refine(
    (names) =>
      new Set(names.map((name) => name.toLowerCase())).size === names.length,
    "Each section needs a different name"
  )
  .refine(
    (names) =>
      !names.some(
        (name) => name.toLowerCase() === DEFAULT_SECTION_NAME.toLowerCase()
      ),
    `“${DEFAULT_SECTION_NAME}” is reserved for classes without sections`
  );

export const departmentSchema = z.object({
  name: z.string().trim().min(3, "Enter the department name"),
  level: z.enum(["primary", "secondary", "higher"]),
  groups: z.array(z.string()),
  headId: z.string(),
});

export type DepartmentValues = z.infer<typeof departmentSchema>;

export const classSchema = z
  .object({
    departmentId: z.string().min(1, "Choose a department"),
    name: z.string().trim().min(2, "Enter the class name"),
    usesSections: z.boolean(),
    sections: sectionNamesSchema,
    seats: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, "Enter the number of seats")
      .refine(
        (value) => Number(value) >= 1 && Number(value) <= 200,
        "Between 1 and 200 seats"
      ),
    classTeacherId: z.string(),
    copySubjects: z.boolean(),
  })
  .refine((values) => !values.usesSections || values.sections.length > 0, {
    path: ["sections"],
    message: "Add at least one section",
  });

export type ClassValues = z.infer<typeof classSchema>;

export const yearSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name, e.g. 2027"),
    starts_on: z.string().min(1, "Choose the first day"),
    ends_on: z.string().min(1, "Choose the last day"),
  })
  .refine((values) => values.starts_on < values.ends_on, {
    path: ["ends_on"],
    message: "The year must end after it starts",
  });

export type YearValues = z.infer<typeof yearSchema>;

export const passMarkSchema = z.object({
  passMark: z
    .string()
    .trim()
    .regex(
      /^(\d{1,3}%|\d{1,3} of \d{1,3})$/,
      "Use a percentage (33%) or marks (17 of 50)"
    ),
});

export type PassMarkValues = z.infer<typeof passMarkSchema>;

const marks = z.string().trim().regex(/^\d{1,3}$/, "Enter a whole number");

/** The institute's own subject (PRD 11 step 6). Marks stay strings in the form. */
export const customSubjectSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z]?\d{2,4}$/, "Like X01 or 901: an optional letter, then 2–4 digits"),
    name: z.string().trim().min(2, "Enter the subject name").max(120),
    nameBn: z.string().trim().max(120),
    level: z.enum(["pre_primary", "primary", "secondary", "higher_secondary"]),
    curriculum: z.enum(["nctb", "madrasah", "english_medium"]),
    fullMarks: marks,
    passMark: marks,
  })
  .refine((v) => Number(v.fullMarks) >= 1, { path: ["fullMarks"], message: "At least 1" })
  .refine((v) => Number(v.passMark) <= Number(v.fullMarks), {
    path: ["passMark"],
    message: "Can't be more than full marks",
  });

export type CustomSubjectValues = z.infer<typeof customSubjectSchema>;
