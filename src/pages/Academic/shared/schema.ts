import { z } from "zod";

/** Bangladeshi mobile without +880, e.g. 1712-234518. */
export const mobileSchema = z
  .string()
  .trim()
  .regex(/^1\d{3}-?\d{6}$/, "Enter a 10-digit mobile number, e.g. 1712-234518");

export const optionalEmail = z
  .string()
  .trim()
  .email("Enter a valid email")
  .or(z.literal(""));

/** "1712-234518" → "1712234518". */
export const digitsOnly = (value: string) => value.replace(/\D/g, "");

export const studentSchema = z.object({
  name: z.string().trim().min(3, "Enter the student’s full name"),
  nameBn: z.string().trim(),
  dob: z.string().min(1, "Enter the date of birth"),
  gender: z.string().min(1, "Choose a gender"),
  birthReg: z
    .string()
    .trim()
    .regex(/^\d{17}$/, "The birth registration number has 17 digits"),
  bloodGroup: z.string(),
  religion: z.string(),
  classId: z.string().min(1, "Choose a class"),
  admissionNumber: z.string().trim().max(80, "Use at most 80 characters"),
  /** Section id. */
  section: z.string().min(1, "Choose a section"),
  group: z.string(),
  /** Empty → next free roll. */
  roll: z
    .string()
    .trim()
    .regex(/^\d*$/, "Roll is a number")
    .refine((value) => !value || (Number.isSafeInteger(Number(value)) && Number(value) > 0), "Roll must be a positive whole number"),
  guardianName: z.string().trim().min(3, "Enter the guardian’s name"),
  relation: z.string(),
  mobile: mobileSchema,
  email: optionalEmail,
  createAccount: z.boolean(),
  /** The API needs a real address to create a student login (ARD 0004 §3). */
  accountEmail: optionalEmail,
});

export const studentCreateSchema = studentSchema.refine(
  (values) => !values.createAccount || !!values.accountEmail,
  {
    path: ["accountEmail"],
    message: "Enter the email the student will sign in with",
  }
);

/** Edit covers the student's own details; placement and guardians have their own flows. */
export const studentEditSchema = studentSchema
  .pick({ name: true, nameBn: true, bloodGroup: true, religion: true, admissionNumber: true })
  .extend({
    // Older or imported records may not have these yet.
    dob: z.string(),
    gender: z.string(),
    birthReg: z
      .string()
      .trim()
      .regex(/^(\d{17})?$/, "The birth registration number has 17 digits"),
  });

export type StudentValues = z.infer<typeof studentSchema>;
export type StudentEditValues = z.infer<typeof studentEditSchema>;

export const teacherSchema = z
  .object({
    employeeNumber: z.string().trim().min(1, "Enter the employee ID").max(40),
    name: z.string().trim().min(3, "Enter the teacher’s full name"),
    nameBn: z.string().trim(),
    gender: z.string().min(1, "Choose a gender"),
    nid: z
      .string()
      .trim()
      .regex(/^(\d{10}|\d{17})$/, "The NID number has 10 or 17 digits"),
    mobile: mobileSchema,
    email: optionalEmail,
    designation: z.string().min(1, "Choose a designation"),
    joined: z.string().min(1, "Enter the joining date"),
    departmentIds: z.array(z.string()).min(1, "Pick at least one department"),
    /** Section id, or "none". */
    classTeacherOf: z.string(),
    createLogin: z.boolean(),
  })
  .refine((values) => !values.createLogin || !!values.email, {
    path: ["email"],
    message: "A teacher login needs a real email address",
  });

export type TeacherValues = z.infer<typeof teacherSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

/** Close a student's placement (transfer out or graduate). */
export const enrollmentEndSchema = z.object({ endedOn: isoDate });
export type EnrollmentEndValues = z.infer<typeof enrollmentEndSchema>;

/** Mark a teacher on leave: from when, and why (optional). */
export const leaveSchema = z.object({
  startsOn: isoDate,
  reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
});
export type LeaveValues = z.infer<typeof leaveSchema>;
