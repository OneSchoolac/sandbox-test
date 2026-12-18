import type { Catalog } from "../../types";
import type en from "../en/results";

const results: Catalog<typeof en> = {
  family: {
    standing: "বর্তমান অবস্থান",
    attendance: "উপস্থিতি",
    title: "ফলাফল",
    descStudent: "তোমার প্রকাশিত পরীক্ষার ফলাফল।",
    descGuardian: "এই স্কুলে আপনার সন্তানদের প্রকাশিত পরীক্ষার ফলাফল।",
    loadLabel: "ফলাফল",
    notLinkedStudent:
      "তোমার শিক্ষার্থী রেকর্ড এখনও এই লগইনের সঙ্গে যুক্ত হয়নি। স্কুল অফিসে যোগাযোগ করো।",
    notLinkedGuardian:
      "এই স্কুলে আপনার অ্যাকাউন্টের সঙ্গে কোনো সন্তান যুক্ত নেই। স্কুল অফিসে যোগাযোগ করুন।",
    chooseChild: "সন্তান বেছে নিন",
    section: "শাখা {{name}}",
    roll: "রোল {{roll}}",
    id: "আইডি {{id}}",
    none: "এখনও কোনো ফলাফল প্রকাশিত হয়নি। স্কুল প্রকাশ করলেই এখানে দেখা যাবে।",
    earlier: "আগের ফলাফল",
    latest: "সর্বশেষ ফলাফল",
    published: "প্রকাশিত {{date}}",
    corrected: "সংশোধিত {{date}}",
    outcome: { pass: "উত্তীর্ণ", fail: "অনুত্তীর্ণ", pending: "অসম্পূর্ণ" },
    failedIn_one: "{{count}}টি বিষয়ে। কোন বিষয়ে, তা পূর্ণ মার্কশিটে আছে।",
    failedIn_other:
      "{{count}}টি বিষয়ে। কোন কোন বিষয়ে, তা পূর্ণ মার্কশিটে আছে।",
    gpa: "GPA",
    grade: "গ্রেড",
    gradeNote: "গ্রেড {{grade}}",
    totalMarks: "মোট নম্বর",
    position: "মেধাক্রম",
    inClass: "শ্রেণিতে",
    inSection: "শাখায় {{position}}",
    positionInClass: "শ্রেণিতে মেধাক্রম {{position}}",
    seeMarksheet: "পূর্ণ মার্কশিট দেখুন",
  },
};

export default results;
