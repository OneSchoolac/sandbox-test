import type { Locale } from "@/hooks/useLocale";

// PRD identity/03 §Register an institute. No Figma frame; English only for now.

const en = {
  title: "Register your institute",
  subtitle: "Start a 14-day free trial. No payment needed.",
  instituteSection: "Your institute",
  youSection: "You (the first admin)",
  instituteName: "Institute name",
  instituteHelp:
    "As it should appear on marksheets and your website. You can add the Bangla name later.",
  fullName: "Full name",
  email: "Work email",
  emailHelp: "You'll sign in with this email.",
  mobile: "Mobile",
  mobileHelp: "For codes and urgent alerts.",
  password: "Password",
  terms: "I accept the {terms} and the {privacy}.",
  termsLink: "Terms",
  privacyLink: "Privacy policy",
  termsRequired: "Accept the terms to continue.",
  submit: "Create institute account",
  haveAccount: "Already on OneSchool?",
  signIn: "Sign in",
  weak: "This password is too common or contains your email. Choose another.",
  rateLimited: "Too many sign-ups from this network. Try again in an hour.",
  network: "Can't reach OneSchool. Check your connection and try again.",
  verify: {
    back: "Change email",
    title: "Check your email",
    subtitle: "We sent a 6-digit code to {email}. It works for 10 minutes.",
    already:
      "Already have an account? We emailed you instead. Check your inbox.",
    submit: "Verify email",
    invalid: "That code isn't right. Check the latest message we sent.",
    expired: "That code has expired. Send a new one.",
    attempts: "Too many wrong codes. Send a new one.",
    welcome: "Welcome to OneSchool. Your 14-day trial has started.",
  },
  validation: {
    instituteName: "Use 3 to 120 characters",
    fullName: "Use 2 to 80 characters",
    email: "Enter a valid email address",
    mobile: "Enter a mobile number like 1712-345678",
  },
};

export type SignupCopy = typeof en;

// TODO(bn): Bangla strings once copy is approved.
export const signupCopy: Record<Locale, SignupCopy> = { en, bn: en };
