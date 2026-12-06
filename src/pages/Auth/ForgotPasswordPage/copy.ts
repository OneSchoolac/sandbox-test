import type { Locale } from "@/hooks/useLocale";

// PRD identity/02. Figma 00.04 – 00.07 have no Bangla frames yet.

const en = {
  backToSignIn: "Back to sign in",
  identifier: {
    title: "Reset your password",
    subtitle:
      "Enter your account email or mobile number. We'll send a 6-digit code.",
    label: "Email or mobile number",
    placeholder: "name@school.edu.bd or 01XXX-XXXXXX",
    required: "Enter your email or mobile number",
    invalid: "Enter a valid email or a Bangladeshi mobile number",
    submit: "Send code",
    note: "Students and guardians can also ask the school office to reset their password.",
  },
  code: {
    back: "Use a different email or mobile",
    title: "Enter the 6-digit code",
    sentTo: "We sent it to {sent_to}. It works for 10 minutes.",
    generic: "If an account matches, we sent a code. It works for 10 minutes.",
    and: " and ",
    submit: "Verify code",
    invalid: "That code isn't right. Check the latest message we sent.",
    expired: "That code has expired. Send a new one.",
    attempts: "Too many wrong codes. Send a new one.",
  },
  password: {
    title: "Set a new password",
    subtitle: "Use something you don't use anywhere else.",
    submit: "Update password",
    weak: "This password is too common or contains your email. Choose another.",
  },
  done: {
    title: "Password updated",
    body: "Sign in with your new password. Other devices were signed out for safety.",
    button: "Back to sign in",
  },
};

export type ForgotCopy = typeof en;

export const forgotCopy: Record<Locale, ForgotCopy> = {
  en,
  // TODO(bn): translate once Figma has Bangla frames for 00.04 – 00.07.
  bn: en,
};
