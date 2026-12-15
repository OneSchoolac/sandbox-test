import { toBdMobile } from "@/lib/password";
import { z } from "zod";
import type authEn from "@/i18n/locales/en/auth";

type ForgotCopy = typeof authEn.forgot;

export const identifierSchema = (copy: ForgotCopy) =>
  z.object({
    identifier: z
      .string()
      .trim()
      .min(1, copy.identifier.required)
      .refine(
        (value) =>
          z.string().email().safeParse(value).success || !!toBdMobile(value),
        copy.identifier.invalid
      ),
  });

export type IdentifierValues = z.infer<ReturnType<typeof identifierSchema>>;
