import type { Catalog } from "../../types";
import type en from "../en/public";

// Bangla drafts need a native-speaker review before ship (i18n spec).
const publicPages: Catalog<typeof en> = {
  checkResult: {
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
    channels: {
      sms: "এসএমএস",
      whatsapp: "হোয়াটসঅ্যাপ",
      email: "ইমেইল",
    },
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

export default publicPages;
