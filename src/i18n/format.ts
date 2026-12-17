// One place for numbers, dates and money (docs/specs/i18n §Frontend).
// Bangla gets Bangla digits and month names, ৳ with South-Asian grouping
// (1,23,456). Grades and GPA pass through unchanged, as on board marksheets.
import {
  format as formatDate,
  formatDistanceStrict,
  type Locale as DateLocale,
} from "date-fns";
import { bn as bnDates, enGB } from "date-fns/locale";
import { currentLocale, type Locale } from "./locale";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** ASCII digits → Bangla digits; everything else untouched. */
export const toBnDigits = (text: string) =>
  text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);

const localized = (text: string, locale: Locale) =>
  locale === "bn" ? toBnDigits(text) : text;

const pick = (locale?: Locale): Locale => locale ?? currentLocale();

/** Bangla digits in `text` when the UI is Bangla. */
export const localizedDigits = (text: string, locale?: Locale) =>
  localized(text, pick(locale));

/** 1234.5 → "1,234.5" / "১,২৩৪.৫" (Bangla uses lakh grouping). */
export function formatNumber(
  value: number,
  options: Intl.NumberFormatOptions = {},
  locale?: Locale
) {
  const lng = pick(locale);
  const text = new Intl.NumberFormat(lng === "bn" ? "en-IN" : "en-US", {
    maximumFractionDigits: 2,
    ...options,
  }).format(value);
  return localized(text, lng);
}

/** 85 → "85%" / "৮৫%". `value` is already a percentage. */
export function formatPercent(value: number, digits = 0, locale?: Locale) {
  return `${formatNumber(value, { maximumFractionDigits: digits, minimumFractionDigits: 0 }, locale)}%`;
}

/** 123456 → "৳1,23,456" / "৳১,২৩,৪৫৬". Whole taka unless the amount has paisa. */
export function formatTaka(amount: number, locale?: Locale) {
  const lng = pick(locale);
  const text = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
  return `৳${localized(text, lng)}`;
}

const DATE_LOCALES: Record<Locale, DateLocale> = { en: enGB, bn: bnDates };

const toDate = (value: Date | string) =>
  typeof value === "string"
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value)
    : value;

/**
 * Date with a date-fns pattern; Bangla month and day names, Bangla digits.
 * "d MMMM yyyy": 14 December 2026 → ১৪ ডিসেম্বর ২০২৬.
 */
export function formatDateIn(
  value: Date | string,
  pattern = "d MMMM yyyy",
  locale?: Locale
) {
  const lng = pick(locale);
  const text = formatDate(toDate(value), pattern, { locale: DATE_LOCALES[lng] });
  return localized(text, lng);
}

/** "2 minutes ago" / "২ মিনিট আগে"; under 10 seconds counts as now (caller words it). */
export function formatAgo(value: Date | string, now: Date, locale?: Locale) {
  const lng = pick(locale);
  const text = formatDistanceStrict(toDate(value), now, {
    addSuffix: true,
    locale: DATE_LOCALES[lng],
  });
  return localized(text, lng);
}

/** Grades and GPA stay in Latin script in every language. */
export const formatGrade = (grade: string) => grade;

/** GPA with two decimals, Latin digits (matches the board marksheet). */
export const formatGpa = (gpa: number) => gpa.toFixed(2);

/** Any count or short number inside a sentence. */
export const formatCount = (value: number, locale?: Locale) =>
  localized(String(value), pick(locale));

export const dateLocale = (locale?: Locale) => DATE_LOCALES[pick(locale)];
