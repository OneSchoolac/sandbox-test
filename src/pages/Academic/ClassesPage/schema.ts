import { z } from "zod";

export const departmentSchema = z.object({
  name: z.string().trim().min(3, "Enter the department name"),
  level: z.enum(["primary", "secondary", "higher"]),
  groups: z.array(z.string()),
  headId: z.string(),
});

export type DepartmentValues = z.infer<typeof departmentSchema>;

export const classSchema = z.object({
  departmentId: z.string().min(1, "Choose a department"),
  name: z.string().trim().min(2, "Enter the class name"),
  sections: z.array(z.string()).min(1, "Add at least one section"),
  seats: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "Enter the number of seats")
    .refine((value) => Number(value) >= 1 && Number(value) <= 200, "Between 1 and 200 seats"),
  classTeacherId: z.string(),
  copySubjects: z.boolean(),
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
    .regex(/^(\d{1,3}%|\d{1,3} of \d{1,3})$/, "Use a percentage (33%) or marks (17 of 50)"),
});

export type PassMarkValues = z.infer<typeof passMarkSchema>;
