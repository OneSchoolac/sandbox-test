import type { Locale } from "@/hooks/useLocale";
import type { SubjectChoicesCopy } from "./SubjectChoicesFields";
import type { ChoiceCopy } from "./subjectChoices";

// Parent-facing copy for the public admission pages (pilot D2/D9).

export const applyCopy: Record<
  Locale,
  {
    title: string;
    loading: string;
    notFound: string;
    closed: string;
    closedHint: string;
    chooseClass: string;
    chooseClassHint: string;
    lastDate: (date: string) => string;
    fee: (amount: string) => string;
    changeClass: string;
    checkStatus: string;
    /** Header button label on phones. */
    statusShort: string;
    subjects: SubjectChoicesCopy &
      ChoiceCopy & {
        title: string;
        hint: string;
        next: string;
        back: string;
        submit: string;
        submitting: string;
      };
    errors: {
      duplicate: string;
      rateLimited: string;
      network: string;
      closed: string;
      loadFailed: string;
      loadFailedHint: string;
      retry: string;
      generic: string;
      fix: string;
    };
    done: {
      title: string;
      number: string;
      keep: string;
      sms: string;
      feeAtOffice: (amount: string) => string;
      print: string;
      status: string;
      another: string;
      copyHint: string;
      copied: string;
    };
  }
> = {
  en: {
    title: "Online admission",
    loading: "Loading the admission form…",
    notFound: "We couldn’t find this institute. Check the link you were given.",
    closed: "Admission is closed right now",
    closedHint: "Please check with the institute for the next admission dates.",
    chooseClass: "Which class are you applying for?",
    chooseClassHint:
      "Choose the class first; the form shows the questions for it.",
    lastDate: (date) => `Last date to apply: ${date}`,
    fee: (amount) => `Application fee ${amount}, paid at the institute office.`,
    changeClass: "Change class",
    checkStatus: "Already applied? Check your application",
    statusShort: "Status",
    subjects: {
      title: "Subjects",
      hint: "Choose the subjects the student will study in this class. The office checks them before admission.",
      next: "Next: choose subjects",
      back: "Back to the form",
      submit: "Submit application",
      submitting: "Submitting…",
      group: "Group",
      groupHint: "Science, Business Studies or Humanities.",
      pickOne: "Choose one.",
      pickUpTo: (n) => `Choose up to ${n}.`,
      optional: "optional",
      religionNote:
        "The religion subject follows the religion given in the form.",
      fourthNote: "Its grade adds to the GPA only above 2.00.",
      chooseGroupFirst: "Choose the group to see its subjects.",
      chooseGroup: "Choose a group.",
      chooseN: (n) => (n === 1 ? "Choose one." : `Choose ${n}.`),
      chooseAtLeast: (n) => `Choose at least ${n}.`,
    },
    errors: {
      duplicate:
        "An application with this ID already exists. Please contact the office.",
      rateLimited:
        "Too many applications from this connection. Please wait a few minutes and try again.",
      network:
        "We couldn’t reach the server. Check your internet and press Submit again; you won’t apply twice.",
      closed: "This form has just closed. Please contact the institute.",
      loadFailed: "We couldn’t load this form.",
      loadFailedHint:
        "Check your internet and try again. If it keeps happening, contact the institute.",
      retry: "Try again",
      generic: "Something went wrong. Please try again.",
      fix: "Please check the highlighted answers.",
    },
    done: {
      title: "Application submitted",
      number: "Your application number",
      keep: "Write this number down or print this page. You need it to check your status and at the office.",
      sms: "We also send updates by SMS to the guardian mobile on the form.",
      feeAtOffice: (amount) =>
        `Pay the application fee of ${amount} at the institute office.`,
      print: "Print",
      status: "Check application status",
      another: "Apply for another child",
      copyHint: "Click to copy",
      copied: "Copied!",
    },
  },
  bn: {
    title: "অনলাইন ভর্তি",
    loading: "ভর্তি ফরম লোড হচ্ছে…",
    notFound: "প্রতিষ্ঠানটি পাওয়া যায়নি। আপনাকে দেওয়া লিংকটি আবার দেখুন।",
    closed: "এখন ভর্তি বন্ধ আছে",
    closedHint: "পরবর্তী ভর্তির তারিখ প্রতিষ্ঠান থেকে জেনে নিন।",
    chooseClass: "কোন শ্রেণিতে ভর্তির আবেদন করছেন?",
    chooseClassHint: "আগে শ্রেণি বেছে নিন; সেই শ্রেণির প্রশ্নগুলো ফরমে আসবে।",
    lastDate: (date) => `আবেদনের শেষ তারিখ: ${date}`,
    fee: (amount) => `আবেদন ফি ${amount}, প্রতিষ্ঠানের অফিসে জমা দিতে হবে।`,
    changeClass: "শ্রেণি পরিবর্তন",
    checkStatus: "আগেই আবেদন করেছেন? আবেদনের অবস্থা দেখুন",
    statusShort: "অবস্থা",
    subjects: {
      title: "বিষয়",
      hint: "এই শ্রেণিতে শিক্ষার্থী যে বিষয়গুলো পড়বে তা বেছে নিন। ভর্তির আগে অফিস যাচাই করবে।",
      next: "পরবর্তী: বিষয় বাছাই",
      back: "ফরমে ফিরে যান",
      submit: "আবেদন জমা দিন",
      submitting: "জমা হচ্ছে…",
      group: "বিভাগ",
      groupHint: "বিজ্ঞান, ব্যবসায় শিক্ষা বা মানবিক।",
      pickOne: "একটি বেছে নিন।",
      pickUpTo: (n) => `সর্বোচ্চ ${n}টি বেছে নিন।`,
      optional: "ঐচ্ছিক",
      religionNote: "ধর্ম বিষয়টি ফরমে দেওয়া ধর্ম অনুযায়ী হবে।",
      fourthNote: "এর গ্রেড পয়েন্ট ২.০০-এর বেশি অংশটুকুই জিপিএ-তে যোগ হয়।",
      chooseGroupFirst: "বিষয় দেখতে আগে বিভাগ বেছে নিন।",
      chooseGroup: "বিভাগ বেছে নিন।",
      chooseN: (n) => (n === 1 ? "একটি বেছে নিন।" : `${n}টি বেছে নিন।`),
      chooseAtLeast: (n) => `অন্তত ${n}টি বেছে নিন।`,
    },
    errors: {
      duplicate:
        "এই আইডি দিয়ে আগেই একটি আবেদন জমা হয়েছে। অনুগ্রহ করে অফিসে যোগাযোগ করুন।",
      rateLimited:
        "এই সংযোগ থেকে অনেকগুলো আবেদন হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।",
      network:
        "সার্ভারে পৌঁছানো যায়নি। ইন্টারনেট দেখে আবার জমা দিন; দুইবার আবেদন হবে না।",
      closed: "ফরমটি এইমাত্র বন্ধ হয়েছে। প্রতিষ্ঠানে যোগাযোগ করুন।",
      loadFailed: "ফরমটি লোড করা যায়নি।",
      loadFailedHint:
        "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। বারবার এমন হলে প্রতিষ্ঠানে যোগাযোগ করুন।",
      retry: "আবার চেষ্টা করুন",
      generic: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
      fix: "চিহ্নিত উত্তরগুলো ঠিক করুন।",
    },
    done: {
      title: "আবেদন জমা হয়েছে",
      number: "আপনার আবেদন নম্বর",
      keep: "নম্বরটি লিখে রাখুন বা পাতাটি প্রিন্ট করুন। অবস্থা দেখতে ও অফিসে এটি লাগবে।",
      sms: "ফরমে দেওয়া অভিভাবকের মোবাইলে SMS-এ আপডেট পাঠানো হবে।",
      feeAtOffice: (amount) => `${amount} আবেদন ফি প্রতিষ্ঠানের অফিসে জমা দিন।`,
      print: "প্রিন্ট",
      status: "আবেদনের অবস্থা দেখুন",
      another: "আরেকজনের জন্য আবেদন",
      copyHint: "কপি করতে ক্লিক করুন",
      copied: "কপি হয়েছে!",
    },
  },
};

export const statusCopy: Record<
  Locale,
  {
    title: string;
    hint: string;
    number: string;
    numberPlaceholder: string;
    mobile: string;
    mobilePlaceholder: string;
    check: string;
    checking: string;
    notFound: string;
    rateLimited: string;
    generic: string;
    applicant: string;
    className: string;
    submitted: string;
    status: string;
    schedule: string;
    venue: string;
    apply: string;
    required: string;
  }
> = {
  en: {
    title: "Application status",
    hint: "Enter the application number and the guardian mobile given on the form.",
    number: "Application number",
    numberPlaceholder: "e.g. APP-27-0042",
    mobile: "Guardian mobile",
    mobilePlaceholder: "01XXXXXXXXX",
    check: "Check status",
    checking: "Checking…",
    notFound: "No application matches this number and mobile.",
    rateLimited: "Too many tries. Please wait and try again later.",
    generic: "Something went wrong. Please try again.",
    applicant: "Applicant",
    className: "Class",
    submitted: "Submitted",
    status: "Status",
    schedule: "Date and time",
    venue: "Venue",
    apply: "Back to the admission form",
    required: "Required",
  },
  bn: {
    title: "আবেদনের অবস্থা",
    hint: "আবেদন নম্বর ও ফরমে দেওয়া অভিভাবকের মোবাইল নম্বর লিখুন।",
    number: "আবেদন নম্বর",
    numberPlaceholder: "যেমন APP-27-0042",
    mobile: "অভিভাবকের মোবাইল",
    mobilePlaceholder: "০১XXXXXXXXX",
    check: "অবস্থা দেখুন",
    checking: "দেখা হচ্ছে…",
    notFound: "এই নম্বর ও মোবাইলের সাথে কোনো আবেদন মেলেনি।",
    rateLimited: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    generic: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
    applicant: "আবেদনকারী",
    className: "শ্রেণি",
    submitted: "জমার তারিখ",
    status: "অবস্থা",
    schedule: "তারিখ ও সময়",
    venue: "স্থান",
    apply: "ভর্তি ফরমে ফিরে যান",
    required: "আবশ্যক",
  },
};

/** Re-admission (পুনঃভর্তি, PRD 12 §4.5): current students into their next class. */
export const readmissionCopy: Record<
  Locale,
  {
    title: string;
    hint: string;
    studentId: string;
    studentIdPlaceholder: string;
    mobile: string;
    mobilePlaceholder: string;
    find: string;
    finding: string;
    required: string;
    invalidMobile: string;
    notFound: string;
    /** 409s where the family just has to wait; English uses the API's named message. */
    waiting: Record<string, string>;
    rateLimited: string;
    generic: string;
    current: (placement: string, year: string) => string;
    next: (className: string) => string;
    decision: Record<string, string>;
    already: (number: string) => string;
    noForm: string;
    another: string;
    siblingsTitle: string;
    siblingsHint: string;
    sibling: Record<
      "can_apply" | "applied" | "waiting" | "not_needed" | "no_form",
      string
    >;
    readmitSibling: string;
    submit: string;
    submitting: string;
    done: string;
    doneHint: string;
    link: string;
  }
> = {
  en: {
    title: "Re-admission",
    hint: "For current students moving to their next class. Enter the student ID and the guardian mobile number the school has.",
    studentId: "Student ID",
    studentIdPlaceholder: "e.g. 20250012",
    mobile: "Guardian mobile",
    mobilePlaceholder: "1XXX-XXXXXX",
    find: "Find student",
    finding: "Finding…",
    required: "Enter both the student ID and the mobile number.",
    invalidMobile: "Enter a 10-digit mobile number after +880.",
    notFound: "No student matches this student ID and mobile number.",
    waiting: {
      readmission_result_pending:
        "The annual result isn't published yet. Re-admission opens once it is.",
      readmission_not_decided:
        "The school hasn't confirmed this student's class for next year yet. Contact the school office.",
      readmission_not_needed:
        "This student doesn't need to re-admit. Contact the school office.",
    },
    rateLimited: "Too many tries. Wait a few minutes and try again.",
    generic: "Something went wrong. Try again.",
    current: (placement, year) => `${placement}, ${year}`,
    next: (className) => `Re-admitting into ${className}`,
    decision: {
      promoted: "Promoted",
      promoted_conditional: "Promoted on condition",
      repeated: "Repeats the class",
    },
    already: (number) => `Re-admission already submitted: ${number}.`,
    noForm:
      "Re-admission isn't open for this class right now. Contact the school office.",
    another: "Another student",
    siblingsTitle: "Other children with this mobile",
    siblingsHint: "Re-admit each child here. Your answers carry over.",
    sibling: {
      can_apply: "Can re-admit",
      applied: "Submitted",
      waiting: "Not open yet",
      not_needed: "No re-admission needed",
      no_form: "Re-admission not open for this class",
    },
    readmitSibling: "Re-admit",
    submit: "Submit re-admission",
    submitting: "Submitting…",
    done: "Re-admission submitted",
    doneHint:
      "Keep this number. The school places students in their new class in the order they re-admitted.",
    link: "Current student? Re-admission",
  },
  bn: {
    title: "পুনঃভর্তি",
    hint: "বর্তমান শিক্ষার্থীদের পরবর্তী শ্রেণিতে ওঠার জন্য। শিক্ষার্থীর আইডি এবং স্কুলে দেওয়া অভিভাবকের মোবাইল নম্বর লিখুন।",
    studentId: "শিক্ষার্থীর আইডি",
    studentIdPlaceholder: "যেমন 20250012",
    mobile: "অভিভাবকের মোবাইল",
    mobilePlaceholder: "1XXX-XXXXXX",
    find: "শিক্ষার্থী খুঁজুন",
    finding: "খোঁজা হচ্ছে…",
    required: "শিক্ষার্থীর আইডি ও মোবাইল নম্বর দুটোই লিখুন।",
    invalidMobile: "+৮৮০-এর পরে ১০ সংখ্যার মোবাইল নম্বর লিখুন।",
    notFound: "এই আইডি ও মোবাইল নম্বরে কোনো শিক্ষার্থী পাওয়া যায়নি।",
    waiting: {
      readmission_result_pending:
        "বার্ষিক পরীক্ষার ফল এখনো প্রকাশিত হয়নি। ফল প্রকাশের পর পুনঃভর্তি শুরু হবে।",
      readmission_not_decided:
        "স্কুল এখনো এই শিক্ষার্থীর আগামী বছরের শ্রেণি নিশ্চিত করেনি। স্কুল অফিসে যোগাযোগ করুন।",
      readmission_not_needed:
        "এই শিক্ষার্থীর পুনঃভর্তির প্রয়োজন নেই। স্কুল অফিসে যোগাযোগ করুন।",
    },
    rateLimited: "অনেকবার চেষ্টা করা হয়েছে। কয়েক মিনিট পরে আবার চেষ্টা করুন।",
    generic: "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।",
    current: (placement, year) => `${placement}, ${year}`,
    next: (className) => `${className}-এ পুনঃভর্তি`,
    decision: {
      promoted: "উত্তীর্ণ",
      promoted_conditional: "শর্তসাপেক্ষে উত্তীর্ণ",
      repeated: "একই শ্রেণিতে থাকবে",
    },
    already: (number) => `পুনঃভর্তির আবেদন আগেই জমা হয়েছে: ${number}।`,
    noForm: "এই শ্রেণির পুনঃভর্তি এখন চালু নেই। স্কুল অফিসে যোগাযোগ করুন।",
    another: "অন্য শিক্ষার্থী",
    siblingsTitle: "এই মোবাইল নম্বরে আরও শিক্ষার্থী",
    siblingsHint:
      "প্রত্যেকের পুনঃভর্তি এখান থেকেই করুন। আগের উত্তরগুলো পূরণ করা থাকবে।",
    sibling: {
      can_apply: "পুনঃভর্তি করা যাবে",
      applied: "জমা হয়েছে",
      waiting: "এখনো চালু হয়নি",
      not_needed: "পুনঃভর্তির প্রয়োজন নেই",
      no_form: "এই শ্রেণির পুনঃভর্তি চালু নেই",
    },
    readmitSibling: "পুনঃভর্তি",
    submit: "পুনঃভর্তির আবেদন জমা দিন",
    submitting: "জমা হচ্ছে…",
    done: "পুনঃভর্তির আবেদন জমা হয়েছে",
    doneHint:
      "এই নম্বরটি রেখে দিন। যে আগে আবেদন করবে, নতুন শ্রেণিতে সে আগে রোল পাবে।",
    link: "বর্তমান শিক্ষার্থী? পুনঃভর্তি",
  },
};
