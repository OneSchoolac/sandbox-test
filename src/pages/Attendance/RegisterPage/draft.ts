// The register saved on the phone while the teacher works (AT-T-08): one
// localStorage entry per member and roll call, with a snapshot of the list so
// a reload without a connection still shows it. Cleared after a submit.
import type {
  RecordStatus,
  RegisterStudent,
  RollCall,
} from "@/api/services/attendanceService";
import { RECORD_STATUSES } from "@/components/Attendance/rollCall";

export type Mark = { status: RecordStatus; note: string | null };
export type Marks = Record<string, Mark>;

type Draft = { v: 1; savedAt: string; base: RollCall; marks: Marks };

export const draftKey = (memberId: string, rollCallKey: string) =>
  `oneschool.attendance.draft.${memberId}.${rollCallKey}`;

export function readDraft(storageKey: string): Draft | null {
  try {
    const raw = localStorage.getItem(storageKey);
    const draft = raw ? (JSON.parse(raw) as Draft) : null;
    return draft?.v === 1 ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(storageKey: string, base: RollCall, marks: Marks) {
  try {
    const draft: Draft = {
      v: 1,
      savedAt: new Date().toISOString(),
      base,
      marks,
    };
    localStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: marking still works, it just isn't kept.
  }
}

export function clearDraft(storageKey: string) {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Nothing to clear.
  }
}

/** Every student starts as Present (AT-T-03), or keeps the stored or drafted mark. */
export function marksFrom(students: RegisterStudent[], drafted?: Marks): Marks {
  return Object.fromEntries(
    students.map((s) => [
      s.student_id,
      drafted?.[s.student_id] ?? {
        status: s.status ?? "present",
        note: s.note,
      },
    ])
  );
}

export function countMarks(students: RegisterStudent[], marks: Marks) {
  const counts = Object.fromEntries(
    RECORD_STATUSES.map((s) => [s, 0])
  ) as Record<RecordStatus, number>;
  for (const s of students)
    counts[marks[s.student_id]?.status ?? "present"] += 1;
  return counts;
}

/** Bangla name when the UI is Bangla and one is on record. */
export const studentName = (s: RegisterStudent, locale: string) =>
  locale === "bn" && s.name_bn ? s.name_bn : s.name;

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
