import { strongPasswordRules, toBdMobile } from "@/lib/password";
import { z } from "zod";
import type { SignupCopy } from "./copy";

export const signupSchema = (copy: SignupCopy) =>
  z.object({
    institute_name: z
      .string()
      .trim()
      .min(3, copy.validation.instituteName)
      .max(120, copy.validation.instituteName),
    name: z
      .string()
      .trim()
      .min(2, copy.validation.fullName)
      .max(80, copy.validation.fullName),
    email: z.string().trim().email(copy.validation.email),
    mobile: z
      .string()
      .trim()
      .refine((value) => toBdMobile(value) !== null, copy.validation.mobile),
    password: z
      .string()
      .refine(
        (value) => strongPasswordRules.every((rule) => rule.test(value)),
        "Meet all three rules below"
      ),
    terms: z.boolean().refine((value) => value, copy.termsRequired),
  });

export type SignupValues = z.infer<ReturnType<typeof signupSchema>>;
