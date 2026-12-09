import { dayNumber } from "./utils";

/**
 * Quote of the day for the teacher home (after the last period, or a day off).
 *
 * Content rule (docs/hackathons/teacher-dashboard-01/sprint-scope.md): nothing
 * controversial or bias-triggering. No political figures, no contested
 * attributions (every line has a traceable `source`), religious lines only with
 * a universal message and one per tradition, nothing on gender, class, caste,
 * ethnicity or comparing nations. Product owner reviews changes to this list.
 *
 * `text` is the original (or the standard English translation of a non-English
 * original); `translation` is the other language.
 */
export type Quote = {
  lang: "bn" | "en";
  text: string;
  translation: string;
  author: string;
  source: string;
};

export const quotes: Quote[] = [
  {
    lang: "bn",
    text: "চিত্ত যেথা ভয়শূন্য, উচ্চ যেথা শির, জ্ঞান যেথা মুক্ত।",
    translation: "Where the mind is without fear and the head is held high; where knowledge is free.",
    author: "রবীন্দ্রনাথ ঠাকুর · Rabindranath Tagore",
    source: "Naibedya (1901); English in Gitanjali, 35",
  },
  {
    lang: "en",
    text: "The highest education is that which does not merely give us information but makes our life in harmony with all existence.",
    translation: "সর্বোচ্চ শিক্ষা সেটিই, যা কেবল তথ্য দেয় না, বরং আমাদের জীবনকে সমগ্র অস্তিত্বের সঙ্গে সামঞ্জস্যপূর্ণ করে।",
    author: "Rabindranath Tagore · রবীন্দ্রনাথ ঠাকুর",
    source: "Personality (1917)",
  },
  {
    lang: "bn",
    text: "বিপদে মোরে রক্ষা করো, এ নহে মোর প্রার্থনা — বিপদে আমি না যেন করি ভয়।",
    translation: "Let me not pray to be sheltered from dangers, but to be fearless in facing them.",
    author: "রবীন্দ্রনাথ ঠাকুর · Rabindranath Tagore",
    source: "Gitanjali (Bangla, 1910); English in Fruit-Gathering, 79",
  },
  {
    lang: "bn",
    text: "যদি তোর ডাক শুনে কেউ না আসে, তবে একলা চলো রে।",
    translation: "If no one answers your call, walk on alone.",
    author: "রবীন্দ্রনাথ ঠাকুর · Rabindranath Tagore",
    source: "“Ekla Chalo Re” (1905)",
  },
  {
    lang: "bn",
    text: "থাকব না কো বদ্ধ ঘরে, দেখব এবার জগৎটাকে।",
    translation: "I won't stay shut inside a room; now I'll go and see the world.",
    author: "কাজী নজরুল ইসলাম · Kazi Nazrul Islam",
    source: "“Sankalpa” (সংকল্প)",
  },
  {
    lang: "bn",
    text: "বল বীর — বল উন্নত মম শির!",
    translation: "Say, brave one — say: my head is held high!",
    author: "কাজী নজরুল ইসলাম · Kazi Nazrul Islam",
    source: "“Bidrohi” (1922)",
  },
  {
    lang: "en",
    text: "Education is the most powerful weapon which you can use to change the world.",
    translation: "শিক্ষা সবচেয়ে শক্তিশালী হাতিয়ার, যা দিয়ে তুমি পৃথিবীকে বদলে দিতে পারো।",
    author: "Nelson Mandela · নেলসন ম্যান্ডেলা",
    source: "Speech at the launch of Mindset Network, 16 July 2003",
  },
  {
    lang: "en",
    text: "It is the supreme art of the teacher to awaken joy in creative expression and knowledge.",
    translation: "সৃজনশীল প্রকাশ ও জ্ঞানের মধ্যে আনন্দ জাগিয়ে তোলাই শিক্ষকের শ্রেষ্ঠ শিল্প।",
    author: "Albert Einstein · আলবার্ট আইনস্টাইন",
    source: "Inscription, Pasadena Junior College observatory (1931)",
  },
  {
    lang: "en",
    text: "While we teach, we learn.",
    translation: "শেখাতে শেখাতেই আমরা শিখি।",
    author: "Seneca · সেনেকা",
    source: "Letters to Lucilius, 7.8 (“homines dum docent discunt”)",
  },
  {
    lang: "en",
    text: "The mind does not require filling like a bottle, but rather, like wood, it only requires kindling.",
    translation: "মন বোতলের মতো ভরে দেওয়ার জিনিস নয়; কাঠের মতো, তাতে কেবল আগুন জ্বেলে দিতে হয়।",
    author: "Plutarch · প্লুতার্ক",
    source: "Moralia, “On Listening to Lectures”, 18",
  },
  {
    lang: "en",
    text: "The roots of education are bitter, but the fruit is sweet.",
    translation: "শিক্ষার শিকড় তেতো, কিন্তু তার ফল মিষ্টি।",
    author: "Aristotle · অ্যারিস্টটল",
    source: "Diogenes Laërtius, Lives of the Eminent Philosophers, 5.18",
  },
  {
    lang: "en",
    text: "When you know a thing, to hold that you know it; and when you do not know a thing, to allow that you do not know it — this is knowledge.",
    translation: "যা জানো তা জানো বলে মানা, আর যা জানো না তা জানো না বলে স্বীকার করা — এটাই জ্ঞান।",
    author: "Confucius · কনফুসিয়াস",
    source: "Analects 2.17 (tr. James Legge)",
  },
  {
    lang: "en",
    text: "If you plan for one year, plant grain. If you plan for ten years, plant trees. If you plan for a hundred years, cultivate people.",
    translation: "এক বছরের পরিকল্পনায় শস্য বোনো, দশ বছরের পরিকল্পনায় গাছ লাগাও, আর শত বছরের পরিকল্পনায় মানুষ গড়ো।",
    author: "Guanzi · গুয়ানজি",
    source: "Guanzi, “Quan Xiu” (ch. 3)",
  },
  {
    lang: "en",
    text: "If he is indeed wise he does not bid you enter the house of his wisdom, but rather leads you to the threshold of your own mind.",
    translation: "যিনি সত্যিই জ্ঞানী, তিনি তোমাকে তাঁর জ্ঞানের ঘরে ডাকেন না; বরং তোমাকে নিয়ে যান তোমার নিজের মনের দোরগোড়ায়।",
    author: "Kahlil Gibran · খলিল জিবরান",
    source: "The Prophet, “On Teaching” (1923)",
  },
  // Faith traditions: one line each, universal message.
  {
    lang: "en",
    text: "Whoever takes a path in search of knowledge, Allah will make easy for him a path to Paradise.",
    translation: "যে ব্যক্তি জ্ঞানের সন্ধানে কোনো পথ চলে, আল্লাহ তার জন্য জান্নাতের পথ সহজ করে দেন।",
    author: "Prophet Muhammad ﷺ · মহানবী মুহাম্মদ ﷺ",
    source: "Sahih Muslim 2699",
  },
  {
    lang: "en",
    text: "There is nothing in this world as purifying as knowledge.",
    translation: "এই জগতে জ্ঞানের মতো পবিত্র আর কিছু নেই।",
    author: "Bhagavad Gita · ভগবদ্‌গীতা",
    source: "Bhagavad Gita 4.38",
  },
  {
    lang: "en",
    text: "Though one may conquer a thousand times a thousand in battle, the noblest victor is the one who conquers oneself.",
    translation: "যুদ্ধে হাজার হাজার জনকে জয় করার চেয়ে নিজেকে জয় করাই শ্রেষ্ঠ বিজয়।",
    author: "The Buddha · গৌতম বুদ্ধ",
    source: "Dhammapada 103 (translation adapted to neutral wording)",
  },
  {
    lang: "en",
    text: "Give instruction to a wise man, and he will be yet wiser; teach a just man, and he will increase in learning.",
    translation: "জ্ঞানীকে উপদেশ দাও, সে আরও জ্ঞানী হবে; ন্যায়বানকে শেখাও, তার জ্ঞান আরও বাড়বে।",
    author: "Book of Proverbs · হিতোপদেশ",
    source: "Proverbs 9:9",
  },
  // Bangla sayings (প্রবাদ).
  {
    lang: "bn",
    text: "শিক্ষাই জাতির মেরুদণ্ড।",
    translation: "Education is the backbone of a nation.",
    author: "বাংলা প্রবাদ · Bangla saying",
    source: "Traditional",
  },
  {
    lang: "bn",
    text: "পরিশ্রম সৌভাগ্যের প্রসূতি।",
    translation: "Hard work is the mother of good fortune.",
    author: "বাংলা প্রবাদ · Bangla saying",
    source: "Traditional",
  },
  {
    lang: "bn",
    text: "যত্ন করলে রত্ন মেলে।",
    translation: "Care and patience find the jewel.",
    author: "বাংলা প্রবাদ · Bangla saying",
    source: "Traditional",
  },
];

/** Same quote all day (Dhaka date), a different one tomorrow. */
export const quoteFor = (date: string) => quotes[dayNumber(date) % quotes.length];
