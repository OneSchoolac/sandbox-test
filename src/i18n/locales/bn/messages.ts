import type { Catalog } from "../../types";
import type en from "../en/messages";

const messages: Catalog<typeof en> = {
  composer: {
    title: "নতুন মেসেজ",
    description:
      "অভিভাবক ও শিক্ষার্থীদের SMS, WhatsApp বা ইমেইল। প্রতিটি মেসেজয় শিক্ষার্থীর নিজের নাম ও শ্রেণি বসে যায়।",
    loadLabel: "মেসেজর অপশন",
    template: "টেমপ্লেট",
    templateHint:
      "শুরুর লেখা, বদলে নিতে পারবেন। হাজিরা, বেতন ও ছুটি এখনও OneSchool-এ নেই, তাই সেগুলো হাতে পাঠাতে হয়।",
    templates: {
      general: "সাধারণ মেসেজ",
      absent: "আজ অনুপস্থিত",
      fee_due: "বেতন বকেয়া",
      exam_ahead: "আসন্ন পরীক্ষা",
      result_published: "ফলাফল প্রকাশ",
      leave_reply: "ছুটির আবেদনের উত্তর",
    },
    exam: "পরীক্ষা",
    chooseExam: "পরীক্ষা বেছে নিন",
    who: "কারা পাবে",
    whoHintTeacher:
      "আপনি যেসব শাখায় পড়ান বা দায়িত্বে আছেন, সেখানে মেসেজ পাঠাতে পারবেন।",
    audience: {
      school: "পুরো স্কুল",
      class_levels: "শ্রেণি",
      sections: "শাখা",
      students: "শিক্ষার্থী",
    },
    allSections: "সব",
    noSections: "চলতি শিক্ষাবর্ষে মেসেজ পাঠানোর মতো কোনো শাখা নেই।",
    selected: "{{count, number}}টি বাছাই করা",
    sendTo: "যাদের কাছে যাবে",
    recipients: {
      guardians: "অভিভাবক",
      students: "শিক্ষার্থী",
      both: "অভিভাবক ও শিক্ষার্থী",
    },
    channels: "মাধ্যম",
    noWhatsapp: "আপনার স্কুলে WhatsApp এখনও চালু হয়নি।",
    message: "মেসেজ",
    messageHint:
      "দুই ভাষাতেই লিখুন: প্রত্যেক অভিভাবক ও শিক্ষার্থী যে ভাষায় OneSchool ব্যবহার করেন, সেটিই পাবেন। একটি ফাঁকা থাকলে সবাই অন্যটি পাবেন।",
    tokens: {
      "{student}": "শিক্ষার্থীর নাম",
      "{class}": "শ্রেণি",
      "{roll}": "রোল",
      "{school}": "স্কুল",
      "{exam}": "পরীক্ষা",
    },
    insert: "{{label}} বসান",
    subject: "ইমেইলের বিষয় (ঐচ্ছিক)",
    textFor: "{{language}} লেখা",
    emptyText: "ফাঁকা: এই ভাষার পাঠকেরা অন্য লেখাটি পাবেন।",
    count: {
      characters_one: "{{count, number}} অক্ষর",
      characters_other: "{{count, number}} অক্ষর",
      gsm: "ইংরেজি",
      unicode: "বাংলা",
      perRecipient_one: "প্রাপকপ্রতি {{count, number}}টি SMS",
      perRecipient_other: "প্রাপকপ্রতি {{count, number}}টি SMS",
      total_one: "মোট {{count, number}}টি SMS ({{recipients}})",
      total_other: "মোট {{count, number}}টি SMS ({{recipients}})",
      readers_one: "{{count, number}} জন পাঠক",
      readers_other: "{{count, number}} জন পাঠক",
      overUnicode:
        "একটি বাংলা SMS-এ ৭০ অক্ষর ধরে, তাই এই লেখা কয়েকটি SMS হয়ে যাবে। নাম বসালে প্রতিটি মেসেজ একটু বড় হয়।",
      overGsm:
        "একটি SMS-এ ১৬০ অক্ষর ধরে, তাই এই লেখা কয়েকটি SMS হয়ে যাবে। নাম বসালে প্রতিটি মেসেজ একটু বড় হয়।",
    },
    before: "পাঠানোর আগে",
    beforeEmpty:
      "কারা পাবে, মাধ্যম ও লেখা বেছে নিন; তারপর দেখা যাবে মেসেজ কার কাছে পৌঁছাবে।",
    checking: "যাচাই করা হচ্ছে…",
    students_one: "{{count, number}} জন শিক্ষার্থী",
    students_other: "{{count, number}} জন শিক্ষার্থী",
    messages_one: "{{count, number}}টি মেসেজ",
    messages_other: "{{count, number}}টি মেসেজ",
    unreachableGuardian: "{{count, number}} জনের অভিভাবকের ফোন/ইমেইল নেই",
    unreachable: "{{count, number}} জনের ফোন/ইমেইল নেই",
    noResult: "{{count, number}} জনের ফলাফল প্রকাশিত হয়নি",
    smsTotal: "{{count, number}}টি SMS লাগবে",
    smsTotalQuota:
      "{{count, number}}টি SMS লাগবে, এ বছর বাকি {{left, number}}টি",
    byLanguage: "{{language}}: {{count, number}}টি SMS ({{recipients}})",
    notEnough: "যথেষ্ট কোটা নেই: SMS/WhatsApp বাদ যাবে, ইমেইল যাবে",
    notSetUp: "{{channels}} চালু নেই; ওই মেসেজগুলো বাদ যাবে।",
    first: "প্রথম মেসেজ",
    firstIn: "প্রথম মেসেজ · {{language}}",
    noReaders:
      "এই প্রাপকদের কেউ {{language}}-তে OneSchool পড়েন না, তাই এই লেখা কেউ পাবেন না। সবাই নিচের {{other}} লেখাটি পাবেন।",
    roster: {
      loading: "শিক্ষার্থী লোড হচ্ছে…",
      all_one: "{{count, number}} জন শিক্ষার্থী পাবে",
      all_other: "সব {{count, number}} জন শিক্ষার্থী পাবে",
      some: "{{total, number}} জনের মধ্যে {{count, number}} জন বাছাই করা",
      choose: "শিক্ষার্থী বাছাই করুন",
      hide: "তালিকা লুকান",
      everyone: "সবাইকে পাঠান",
      selectAll: "সব বাছাই",
      clear: "সব বাদ",
      roll: "রোল {{roll, number}}",
    },
    cancel: "বাতিল",
    send: "পাঠান",
    sendCount: "{{count, number}}টি পাঠান",
    remove: "{{label}} সরান",
    searchStudents: "নাম বা ভর্তি নম্বর দিয়ে খুঁজুন",
    added: "যোগ হয়েছে",
    noStudents: "কোনো শিক্ষার্থী পাওয়া যায়নি",
    searching: "খোঁজা হচ্ছে…",
  },
  languages: { en: "ইংরেজি", bn: "বাংলা" },
};

export default messages;
