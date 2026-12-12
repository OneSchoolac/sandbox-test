import type { Locale } from "@/hooks/useLocale";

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
    errors: {
      duplicate: string;
      rateLimited: string;
      network: string;
      closed: string;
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
    errors: {
      duplicate:
        "An application with this ID already exists. Please contact the office.",
      rateLimited:
        "Too many applications from this connection. Please wait a few minutes and try again.",
      network:
        "We couldn’t reach the server. Check your internet and press Submit again; you won’t apply twice.",
      closed: "This form has just closed. Please contact the institute.",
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
    errors: {
      duplicate:
        "এই আইডি দিয়ে আগেই একটি আবেদন জমা হয়েছে। অনুগ্রহ করে অফিসে যোগাযোগ করুন।",
      rateLimited:
        "এই সংযোগ থেকে অনেকগুলো আবেদন হয়েছে। কয়েক মিনিট পর আবার চেষ্টা করুন।",
      network:
        "সার্ভারে পৌঁছানো যায়নি। ইন্টারনেট দেখে আবার জমা দিন; দুইবার আবেদন হবে না।",
      closed: "ফরমটি এইমাত্র বন্ধ হয়েছে। প্রতিষ্ঠানে যোগাযোগ করুন।",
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
