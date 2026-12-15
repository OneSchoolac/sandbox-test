import { z } from "zod";
import type authEn from "@/i18n/locales/en/auth";

type LoginCopy = typeof authEn.login;

// Email + non-empty password only. Never check password rules on sign-in: old
// passwords may predate the policy.
export const loginSchema = (copy: LoginCopy) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, copy.emailRequired)
      .email(copy.emailInvalid),
    password: z.string().min(1, copy.passwordRequired),
    remember: z.boolean(),
  });

export type LoginValues = z.infer<ReturnType<typeof loginSchema>>;
