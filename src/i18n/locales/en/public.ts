// Public pages without sign-in: result check (PRD 08 R-S1).
const publicPages = {
  checkResult: {
    title: "Exam results",
    hint: "Enter the student and a mobile number or email the school has for the student or a guardian.",
    exam: "Exam",
    examPlaceholder: "Choose the exam",
    noExams: "No results are published yet.",
    byId: "Student ID",
    byRoll: "Class and roll",
    studentId: "Student ID",
    studentIdPlaceholder: "e.g. 2026-0042",
    section: "Class and section",
    sectionPlaceholder: "Choose the class",
    roll: "Roll",
    contact: "Mobile or email",
    contactPlaceholder: "01XXXXXXXXX or name@example.com",
    contactHint: "Must match the number or email on the school's record.",
    sendCopy: "Send me a copy",
    channels: {
      sms: "SMS",
      whatsapp: "WhatsApp",
      email: "Email",
    },
    check: "See result",
    checking: "Checking…",
    required: "Required",
    notFound: "No published result matches these details.",
    notFoundDetail:
      "Check the student ID or roll, and use the mobile or email the school has on record.",
    rateLimited: "Too many tries. Please wait a few minutes and try again.",
    generic: "Something went wrong. Please try again.",
    unavailable: "This school's results aren't available here.",
    sent: "A copy was sent by",
    notSent: "Not sent by",
    print: "Print",
    another: "Check another result",
  },
};

export default publicPages;
