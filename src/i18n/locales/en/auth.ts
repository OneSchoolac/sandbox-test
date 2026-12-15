// Sign-in, password reset and institute sign-up (PRD identity). Moved from the
// pages' copy.ts modules (i18n spec, slice C).
const auth = {
  login: {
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
  },
  forgot: {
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
      generic:
        "If an account matches, we sent a code. It works for 10 minutes.",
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
  },
  signup: {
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
  },
  yourSchool: "your school",
  errors: {
    invalid_credentials:
      "Email or password isn't right. After 5 wrong tries the account locks for 15 minutes.",
    account_locked:
      "Too many wrong tries. Try again in {{n}} minutes, or reset your password.",
    rate_limited:
      "Too many attempts from this network. Wait a minute and try again.",
    network: "Can't reach OneSchool. Check your connection and try again.",
    code_invalid: "That code isn't right.",
    code_expired: "That code has expired. Send a new one.",
    institute_suspended:
      "Your school has paused OneSchool. Ask your school office.",
    role_disabled: "This dashboard is turned off at your school.",
    student_login_below_min_class:
      "Student sign-in starts from a higher class at {{institute}}. Use your guardian's account for now.",
    membership_unusable:
      "Your account at {{institute}} is turned off. Ask your school office.",
    code_attempts_exceeded: "Too many wrong codes. Send a new one.",
    weak_password:
      "This password is too common or contains your email. Choose another.",
    challenge_expired: "That took too long. Sign in again.",
  },
};

export default auth;
