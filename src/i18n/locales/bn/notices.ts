import type { Catalog } from "../../types";
import type en from "../en/notices";

const notices: Catalog<typeof en> = {
  title: "নোটিশ",
  descManage: "শিক্ষার্থী, পরিবার ও স্টাফদের জন্য স্কুলের ঘোষণা।",
  descRead: "আপনার স্কুলের চলতি ঘোষণা।",
  create: "নোটিশ তৈরি করুন",
  loadLabel: "নোটিশ",
  posted: "প্রকাশ {{date}}",
  until: "{{date}} পর্যন্ত",
  expires: "মেয়াদ শেষ {{date}}",
  editDraft: "খসড়া এডিট করুন",
  publishNow: "এখনই প্রকাশ করুন",
  archive: "আর্কাইভ",
  published: "নোটিশ প্রকাশিত হয়েছে",
  archived: "নোটিশ আর্কাইভ হয়েছে",
  emptyManage: "দেখানোর মতো কোনো নোটিশ নেই।",
  emptyRead: "আপনার স্কুলের কোনো চলতি নোটিশ নেই।",
  previous: "আগের",
  next: "পরের",
  page: "পৃষ্ঠা {{page}}",
  draftSaved: "খসড়া সেভ হয়েছে",
  saveDraft: "খসড়া সেভ করুন",
  fields: {
    title: "শিরোনাম",
    titleBn: "বাংলায় শিরোনাম (ঐচ্ছিক)",
    titleBnHint: "যাঁরা বাংলায় OneSchool ব্যবহার করেন, তাঁরা এটি দেখবেন।",
    message: "মেসেজ",
    audience: "কারা দেখবে",
    expiry: "মেয়াদ (ঐচ্ছিক)",
  },
  audiences: {
    all: "সবাই",
    students: "শিক্ষার্থী",
    guardians: "অভিভাবক",
    teachers: "শিক্ষক",
    staff: "স্টাফ",
  },
  statuses: {
    draft: "খসড়া",
    scheduled: "নির্ধারিত",
    published: "প্রকাশিত",
    archived: "আর্কাইভ করা",
  },
};

export default notices;
