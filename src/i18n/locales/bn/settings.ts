import type { Catalog } from "../../types";
import type en from "../en/settings";

const settings: Catalog<typeof en> = {
  tab: "সেটিংস",
  title: "সেটিংস",
  description: "এই স্কুল কীভাবে সাজানো আছে। প্রতিটি অংশ আলাদাভাবে সেভ হয়।",
  descriptionReadOnly: "OneSchool আপনার স্কুল যেভাবে সাজিয়েছে।",
  managed:
    "OneSchool এগুলো পরিচালনা করে। কোনো সেটিং বদলাতে OneSchool সাপোর্টে যোগাযোগ করুন।",
  loadLabel: "সেটিংস",
  badge: { default: "ডিফল্ট", overridden: "বদলানো" },
  defaultIs: "ডিফল্ট: {{value}}",
  reset: "ডিফল্টে ফেরান",
  resetDone: "{{field}} ডিফল্টে ফিরেছে",
  save: "সেভ করুন",
  saving: "সেভ হচ্ছে…",
  saved: "{{section}} সেভ হয়েছে",
  unsaved: {
    title: "সেভ না করেই চলে যাবেন?",
    description: "{{sections}}-এর পরিবর্তন এখনও সেভ হয়নি।",
    stay: "থাকুন",
    leave: "সেভ না করে যান",
  },
  none: "নেই",
  seconds: "{{count, number}} সেকেন্ড",
  sections: {
    language: {
      title: "ভাষা ও অঞ্চল",
      description: "শুরুতে কোন ভাষা দেখাবে, আর ছাপা কাগজপত্র কোন ভাষায় হবে।",
    },
    family: {
      title: "পরিবারের অভিজ্ঞতা",
      description: "এই স্কুলে শিক্ষার্থী ও অভিভাবকের ড্যাশবোর্ড কেমন হবে।",
    },
    dashboard: {
      title: "ড্যাশবোর্ড",
      description:
        "শিক্ষকের “আজ” প্যানেল খোলা থাকলে কতক্ষণ পরপর নতুন তথ্য দেখবে। বেশি সময় দিলে মোবাইল ডেটা বাঁচে।",
    },
    routine: {
      title: "রুটিনের নিয়ম",
      description: "ক্লাস রুটিন বানানোর সময়ের সতর্কতা। এগুলো সেভ আটকায় না।",
    },
  },
  fields: {
    default_locale: {
      label: "ডিফল্ট ভাষা",
      hint: "যাঁরা নিজে ভাষা বেছে নেননি, তাঁদের জন্য। নিজের পছন্দই সবসময় আগে।",
    },
    document_locale: {
      label: "কাগজপত্রের ভাষা",
      hint: "মার্কশিট, প্রবেশপত্র ও রসিদ।",
    },
    student_login_min_class: {
      label: "যে শ্রেণি থেকে শিক্ষার্থী লগইন",
      hint: "ছোটরা অভিভাবকের অ্যাকাউন্ট ব্যবহার করবে।",
    },
    playful_effects: {
      label: "আনন্দময় ইফেক্ট",
      hint: "পরিবারের স্ক্রিনে অ্যানিমেশন ও উদযাপন। কম-নড়াচড়ার সেটিং থাকা ডিভাইসে অ্যানিমেশন চলে না।",
    },
    guardian_milestones: {
      label: "অভিভাবকের জন্য মাইলস্টোন",
      hint: "অভিভাবক হোম স্ক্রিনে সন্তানের মাইলস্টোন দেখবেন।",
    },
    refresh_seconds: {
      label: "কত সেকেন্ড পরপর",
      hint: "{{min, number}} থেকে {{max, number}} সেকেন্ড।",
    },
    attendance_live_seconds: {
      label: "হাজিরার লাইভ প্যানেল কত সেকেন্ড পরপর",
      hint: "অ্যাডমিন ও শিক্ষকের হোমের লাইভ হাজিরা কত ঘন ঘন হালনাগাদ হবে। {{min, number}} থেকে {{max, number}} সেকেন্ড।",
    },
    teacher_daily_limit: {
      label: "দিনে শিক্ষকপ্রতি ক্লাস",
      hint: "এক দিনে এর বেশি হলে সতর্কতা দেখাবে।",
    },
  },
  options: {
    locale: {
      none: "ভূমিকা অনুযায়ী (পরিবারের জন্য বাংলা, স্টাফের জন্য ইংরেজি)",
      en: "ইংরেজি",
      bn: "বাংলা",
    },
    document: { en: "ইংরেজি", bn: "বাংলা", both: "দুই ভাষাতেই" },
    playful: {
      user_opt_out: "চালু (চাইলে বন্ধ করা যাবে)",
      user_opt_in: "বন্ধ (চাইলে চালু করা যাবে)",
      locked_off: "সবার জন্য বন্ধ",
    },
    onOff: { true: "দেখাবে", false: "দেখাবে না" },
    noLimit: "সব শ্রেণি",
  },
  errors: {
    range: "{{min, number}} থেকে {{max, number}}-এর মধ্যে পূর্ণ সংখ্যা দিন।",
  },
};

export default settings;
