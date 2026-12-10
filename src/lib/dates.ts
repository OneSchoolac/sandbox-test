// How the school shows dates (D12, docs/prd/dashboard/10-academic-calendar.md §Date display).
//
// The settings come from `GET /auth/me` (`date_settings`). `useDateSettings()` keeps
// the current ones here, so plain helpers (`formatDay`, `formatSpan`, `altDates`)
// can format without threading props. Page roots call the hook, which also makes
// them re-render when the Admin changes the settings.
import { addDays, format, isValid, parse, parseISO } from "date-fns";

export type DateFormatKey = "dd/mm/yyyy" | "dd-mm-yyyy" | "d mmm yyyy";

export type DateSettings = {
  date_format: DateFormatKey;
  /** Show the Bangabda date (Bangladesh's revised Bangla calendar). */
  show_bangla: boolean;
  /** Show the Hijri date. */
  show_hijri: boolean;
  /** Days added to the computed Hijri date to match local moon sighting (−2…2). */
  hijri_offset: number;
};

export const DEFAULT_DATE_SETTINGS: DateSettings = {
  date_format: "dd/mm/yyyy",
  show_bangla: false,
  show_hijri: false,
  hijri_offset: 0,
};

export const DATE_FORMAT_OPTIONS: { value: DateFormatKey; label: string; example: string }[] = [
  { value: "dd/mm/yyyy", label: "dd/mm/yyyy", example: "16/12/2026" },
  { value: "dd-mm-yyyy", label: "dd-mm-yyyy", example: "16-12-2026" },
  { value: "d mmm yyyy", label: "d mmm yyyy", example: "16 Dec 2026" },
];

/** date-fns patterns for each setting (display and typing). */
const PATTERN: Record<DateFormatKey, string> = {
  "dd/mm/yyyy": "dd/MM/yyyy",
  "dd-mm-yyyy": "dd-MM-yyyy",
  "d mmm yyyy": "d MMM yyyy",
};

let current: DateSettings = DEFAULT_DATE_SETTINGS;

export const setCurrentDateSettings = (next: DateSettings | null | undefined) => {
  current = next ?? DEFAULT_DATE_SETTINGS;
};

export const currentDateSettings = () => current;

export const datePattern = (key: DateFormatKey = current.date_format) => PATTERN[key] ?? PATTERN["dd/mm/yyyy"];

const toDate = (value: string | Date) => (typeof value === "string" ? parseISO(value) : value);

/** A date in the school's format, e.g. 16/12/2026 or 16 Dec 2026. */
export const formatDay = (value: string | Date, key?: DateFormatKey) => format(toDate(value), datePattern(key));

/** One day, or "from – to". */
export const formatSpan = (from: string, to: string) =>
  from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;

/** Text typed in the school's format → yyyy-mm-dd, or null when it isn't a date. */
export const parseDay = (text: string, key: DateFormatKey = current.date_format): string | null => {
  const clean = text.trim();
  if (!clean) return null;
  for (const pattern of [datePattern(key), "yyyy-MM-dd"]) {
    const parsed = parse(clean, pattern, new Date(2000, 0, 1));
    if (isValid(parsed) && parsed.getFullYear() >= 1900 && parsed.getFullYear() <= 2200) {
      return format(parsed, "yyyy-MM-dd");
    }
  }
  return null;
};

// ------------------------------------------------------------------ Bangla digits

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const bnDigits = (value: number | string) => String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

// ------------------------------------------------------------------ Bangabda

export const BANGLA_MONTHS = [
  "বৈশাখ",
  "জ্যৈষ্ঠ",
  "আষাঢ়",
  "শ্রাবণ",
  "ভাদ্র",
  "আশ্বিন",
  "কার্তিক",
  "অগ্রহায়ণ",
  "পৌষ",
  "মাঘ",
  "ফাল্গুন",
  "চৈত্র",
] as const;

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/**
 * Bangladesh's revised Bangla calendar (Bangla Academy, 2019): the year starts on
 * 14 April; Boishakh–Ashwin have 31 days, the rest 30, Falgun 29 (30 when the
 * Gregorian year it falls in is a leap year). 16 December = 1 Poush.
 */
export function bangabda(value: string | Date): { day: number; month: number; year: number } {
  const d = toDate(value);
  const y = d.getFullYear();
  const startYear = d >= new Date(y, 3, 14) ? y : y - 1;
  let index = Math.round((Date.UTC(y, d.getMonth(), d.getDate()) - Date.UTC(startYear, 3, 14)) / 86_400_000);
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let month = 0;
  while (month < 11 && index >= lengths[month]) {
    index -= lengths[month];
    month += 1;
  }
  return { day: index + 1, month, year: startYear - 593 };
}

export const formatBangabda = (value: string | Date) => {
  const b = bangabda(value);
  return `${bnDigits(b.day)} ${BANGLA_MONTHS[b.month]} ${bnDigits(b.year)}`;
};

// ------------------------------------------------------------------ Hijri

const hijriFormat = (() => {
  try {
    return new Intl.DateTimeFormat("bn-BD-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return null;
  }
})();

/** Hijri day, month name (Bangla) and year, after the school's moon-sighting offset. */
export function hijri(value: string | Date, offset = current.hijri_offset) {
  if (!hijriFormat) return null;
  const d = addDays(toDate(value), offset);
  const parts = hijriFormat.formatToParts(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: get("day"), month: get("month"), year: get("year") };
}

export const formatHijri = (value: string | Date, offset?: number) => {
  const h = hijri(value, offset);
  return h ? `${h.day} ${h.month} ${h.year} হি.` : "";
};

// ------------------------------------------------------------------ side by side

/** The other calendars the school shows for one day (may be empty). */
export const altDates = (value: string | Date, settings: DateSettings = current): string[] => {
  const out: string[] = [];
  if (settings.show_bangla) out.push(`${formatBangabda(value)} বঙ্গাব্দ`);
  if (settings.show_hijri) {
    const h = formatHijri(value, settings.hijri_offset);
    if (h) out.push(h);
  }
  return out;
};

/** "অগ্রহায়ণ–পৌষ ১৪৩৩ · জমাদিউস সানি–রজব ১৪৪৮" for a Gregorian month (first..last day). */
export const altMonthLabel = (first: Date, last: Date, settings: DateSettings = current): string => {
  const out: string[] = [];
  if (settings.show_bangla) {
    const a = bangabda(first);
    const b = bangabda(last);
    const months = a.month === b.month ? BANGLA_MONTHS[a.month] : `${BANGLA_MONTHS[a.month]}–${BANGLA_MONTHS[b.month]}`;
    const years = a.year === b.year ? bnDigits(a.year) : `${bnDigits(a.year)}–${bnDigits(b.year)}`;
    out.push(`${months} ${years}`);
  }
  if (settings.show_hijri) {
    const a = hijri(first, settings.hijri_offset);
    const b = hijri(last, settings.hijri_offset);
    if (a && b) {
      const months = a.month === b.month ? a.month : `${a.month}–${b.month}`;
      const years = a.year === b.year ? a.year : `${a.year}–${b.year}`;
      out.push(`${months} ${years} হি.`);
    }
  }
  return out.join(" · ");
};
