import { toBdMobile } from "@/lib/password";
import { z } from "zod";

export const createUserSchema = z
  .object({
    role: z.enum(["admin", "staff", "teacher", "student", "guardian"]),
    name: z.string().trim().min(2, "Enter the full name").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    mobile: z
      .string()
      .trim()
      .refine(
        (v) => !v || toBdMobile(v) !== null,
        "Enter a mobile number like 1712-345678"
      ),
    title: z.string().trim().max(80),
    sendLink: z.boolean(),
  })
  .refine((v) => v.role !== "staff" || v.title.length > 0, {
    path: ["title"],
    message: "Enter the duty, e.g. Admission desk",
  });

export type CreateUserValues = z.infer<typeof createUserSchema>;
