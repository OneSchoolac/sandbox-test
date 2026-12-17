// Monthly sheet and fines wording and colours (#56). Status colours stay in
// these local tone maps, next to `recordTone` in rollCall.ts.
import type {
  DayCellStatus,
  FineStatus,
} from "@/api/services/attendanceService";
import type { Tone } from "@/lib/tones";
import { recordTone } from "./rollCall";

export const cellTone: Record<DayCellStatus, Tone> = {
  ...recordTone,
  not_taken: "neutral",
  not_enrolled: "neutral",
  upcoming: "neutral",
};

export const fineStatusTone: Record<FineStatus, Tone> = {
  due: "danger",
  partly_paid: "warning",
  paid: "success",
  waived: "neutral",
  partly_waived: "purple",
};

export const FINE_STATUSES: FineStatus[] = [
  "due",
  "partly_paid",
  "paid",
  "partly_waived",
  "waived",
];

/** "YYYY-MM" of a Date in Dhaka (the school's calendar). */
export function monthOf(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}`;
}

/** "2027-02" + 1 → "2027-03". */
export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
