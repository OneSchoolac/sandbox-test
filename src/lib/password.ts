import { z } from "zod";

// Password rules shared by sign-up, change password and the strength meter.

export type PasswordRule = {
  id: "length" | "number" | "mix";
  /** English label; the UI shows `common:password.rules.<id>`. */
  label: string;
  test: (value: string) => boolean;
};

/** Rules from Figma 05.01 ("Use 10+ characters with a number and a symbol"). */
export const strongPasswordRules: PasswordRule[] = [
  {
    id: "length",
    label: "At least 10 characters",
    test: (value) => value.length >= 10,
  },
  { id: "number", label: "Has a number", test: (value) => /\d/.test(value) },
  {
    id: "mix",
    label: "Has a letter and a symbol",
    test: (value) => /[A-Za-z]/.test(value) && /[^A-Za-z0-9]/.test(value),
  },
];

/** 0–4: one point per rule met, plus one for 14+ characters. */
export function passwordScore(value: string, rules = strongPasswordRules) {
  if (!value) return 0;
  const met = rules.filter((rule) => rule.test(value)).length;
  return Math.min(4, met + (value.length >= 14 ? 1 : 0));
}

/** New password + confirmation, as used by reset and change-password forms. */
export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .refine(
        (value) => strongPasswordRules.every((rule) => rule.test(value)),
        // An i18n key: FormMessage translates messages that are keys.
        "password.meetRules"
      ),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "password.mismatch",
  });

export type NewPasswordValues = z.infer<typeof newPasswordSchema>;

/**
 * Bangladeshi mobile in any common form (01712-345678, +880 1712 345678) →
 * E.164 (+8801712345678); null when it isn't one.
 */
export function toBdMobile(value: string) {
  const digits = value.replace(/[\s-]/g, "");
  const match = /^(?:\+?880)?0?(1\d{9})$/.exec(digits);
  return match ? `+880${match[1]}` : null;
}
