import type { Locale } from "@/hooks/useLocale";

// Public result check (PRD 08 R-S1).
export const checkResultCopy: Record<
  Locale,
  {
    title: string;
    hint: string;
    exam: string;
    examPlaceholder: string;
    noExams: string;
    byId: string;
    byRoll: string;
    studentId: string;
    studentIdPlaceholder: string;
    section: string;
    sectionPlaceholder: string;
    roll: string;
    contact: string;
    contactPlaceholder: string;
    contactHint: string;
    sendCopy: string;
    channels: Record<"sms" | "whatsapp" | "email", string>;
    check: string;
    checking: string;
    required: string;
    notFound: string;
    notFoundDetail: string;
    rateLimited: string;
    generic: string;
    unavailable: string;
    sent: string;
    notSent: string;
    print: string;
    another: string;
  }
> = {
  en: {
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
    channels: { sms: "SMS", whatsapp: "WhatsApp", email: "Email" },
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
  bn: {
    title: "পরীক্ষার ফলাফল",
    hint: "শিক্ষার্থীর তথ্য এবং স্কুলের রেকর্ডে থাকা শিক্ষার্থী বা অভিভাবকের মোবাইল নম্বর বা ইমেইল দিন।",
    exam: "পরীক্ষা",
    examPlaceholder: "পরীক্ষা বেছে নিন",
    noExams: "এখনো কোনো ফলাফল প্রকাশিত হয়নি।",
    byId: "শিক্ষার্থী আইডি",
    byRoll: "শ্রেণি ও রোল",
    studentId: "শিক্ষার্থী আইডি",
    studentIdPlaceholder: "যেমন 2026-0042",
    section: "শ্রেণি ও শাখা",
    sectionPlaceholder: "শ্রেণি বেছে নিন",
    roll: "রোল",
    contact: "মোবাইল বা ইমেইল",
    contactPlaceholder: "01XXXXXXXXX বা name@example.com",
    contactHint: "স্কুলের রেকর্ডে থাকা নম্বর বা ইমেইলের সাথে মিলতে হবে।",
    sendCopy: "আমাকে একটি কপি পাঠান",
    channels: { sms: "এসএমএস", whatsapp: "হোয়াটসঅ্যাপ", email: "ইমেইল" },
    check: "ফলাফল দেখুন",
    checking: "দেখা হচ্ছে…",
    required: "আবশ্যক",
    notFound: "এই তথ্যের সাথে মেলে এমন কোনো প্রকাশিত ফলাফল নেই।",
    notFoundDetail:
      "শিক্ষার্থী আইডি বা রোল যাচাই করুন, এবং স্কুলের রেকর্ডে থাকা মোবাইল বা ইমেইল দিন।",
    rateLimited: "অনেকবার চেষ্টা করা হয়েছে। কয়েক মিনিট পরে আবার চেষ্টা করুন।",
    generic: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
    unavailable: "এই স্কুলের ফলাফল এখানে পাওয়া যাচ্ছে না।",
    sent: "কপি পাঠানো হয়েছে",
    notSent: "পাঠানো যায়নি",
    print: "প্রিন্ট",
    another: "আরেকটি ফলাফল দেখুন",
  },
};
