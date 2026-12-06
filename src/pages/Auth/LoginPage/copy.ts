import type { Locale } from "@/hooks/useLocale";

// PRD identity/01. Bangla comes from Figma 00.01 where it exists; the rest is
// English until translated.

const en = {
  title: "Sign in",
  subtitle: "Welcome back. Use the email linked to your OneSchool account.",
  email: "Email",
  emailPlaceholder: "name@school.edu.bd",
  emailHelp:
    "Students and guardians: use the email your school registered for you. Not sure which one? Ask your school office.",
  emailRequired: "Enter your email",
  emailInvalid: "Enter a valid email address",
  password: "Password",
  passwordPlaceholder: "Enter your password",
  passwordRequired: "Enter your password",
  forgot: "Forgot password?",
  remember: "Keep me signed in on this device",
  submit: "Sign in",
  or: "or",
  checkResult: "Check a result without signing in",
  newSchool: "Registering a new school?",
  register: "Register your institute",
  sessionEnded: "Your session ended. Sign in again to continue.",
  passwordUpdated: "Password updated. Sign in with your new password.",
  resetLink: "reset your password",
  code: {
    back: "Back to sign in",
    title: "Enter the code we sent",
    subtitle:
      "For your security we ask for a code every time you sign in. We sent it to {sent_to}. It works for 5 minutes.",
    submit: "Verify and sign in",
    byEmail: "Send it by email instead",
    bySms: "Send it by SMS instead",
    resend: {
      prompt: "Didn't get it?",
      wait: "New code in",
      action: "Send a new code",
    },
  },
};

export type LoginCopy = typeof en;

export const loginCopy: Record<Locale, LoginCopy> = {
  en,
  bn: {
    ...en,
    title: "সাইন ইন",
    subtitle:
      "আবারও স্বাগতম। আপনার OneSchool অ্যাকাউন্টের ইমেইল দিয়ে সাইন ইন করুন।",
    email: "ইমেইল",
    emailHelp:
      "শিক্ষার্থী ও অভিভাবক: স্কুলে নিবন্ধিত ইমেইলটি ব্যবহার করুন। নিশ্চিত না হলে স্কুল অফিসে জিজ্ঞেস করুন।",
    password: "পাসওয়ার্ড",
    passwordPlaceholder: "পাসওয়ার্ড লিখুন",
    forgot: "পাসওয়ার্ড ভুলে গেছেন?",
    submit: "সাইন ইন",
    // TODO(bn): the remaining strings.
  },
};
