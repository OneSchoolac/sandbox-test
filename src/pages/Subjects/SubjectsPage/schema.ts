import { z } from "zod";
import { curriculumLabels, groupLabels, levelLabels, typeLabels } from "./data";
import type { SubjectCurriculum, SubjectGroup, SubjectLevel, SubjectType } from "./type";

// Validation shared by the add / edit modal (03.02 – 03.03) and CSV import (03.05).

const keysOf = <T extends string>(record: Record<T, string>) =>
  Object.keys(record) as [T, ...T[]];

export const optionsOf = <T extends string>(record: Record<T, string>) =>
  keysOf(record).map((value) => ({ value, label: record[value] }));

const marks = z
  .string()
  .trim()
  .regex(/^\d{1,3}$/, "Whole number");

export const subjectSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z]?\d{2,4}$/, "Use the board code, e.g. 147 or P05"),
    name: z.string().trim().min(2, "Enter the English name"),
    nameBn: z.string().trim(),
    level: z.enum(keysOf<SubjectLevel>(levelLabels)),
    group: z.enum(keysOf<SubjectGroup>(groupLabels)),
    type: z.enum(keysOf<SubjectType>(typeLabels)),
    curriculum: z.enum(keysOf<SubjectCurriculum>(curriculumLabels)),
    fullMarks: marks,
    passMark: marks,
    practicalMarks: z.string(),
  })
  .refine((values) => Number(values.passMark) <= Number(values.fullMarks), {
    path: ["passMark"],
    message: "Can’t be more than full marks",
  })
  .refine(
    (values) => Number(values.practicalMarks) < Number(values.fullMarks),
    {
      path: ["practicalMarks"],
      message: "Must be less than full marks",
    }
  );
