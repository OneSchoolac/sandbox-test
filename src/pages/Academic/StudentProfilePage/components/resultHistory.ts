import type { ApiResultRow } from "@/api/services/schoolService";
import { sectionLabel } from "@/utils/sections";

export type ExamResult = {
  id: string;
  name: string;
  type: ApiResultRow["exam_type"];
  publishedAt: string | null;
  section: string | null;
  rows: ApiResultRow[];
  obtained: number;
  full: number;
  /** null when nothing was marked (all exempt). */
  percent: number | null;
  passed: number;
  failed: number;
  absent: number;
};

export type SubjectTrend = { id: string; code: string; name: string; percent: number; exams: number };

export type ResultOverview = {
  exams: ExamResult[];
  latest: ExamResult | undefined;
  average: number | null;
  best: ExamResult | undefined;
  /** Change in percent from the previous exam to the latest one. */
  change: number | null;
  passRate: number | null;
  strongest: SubjectTrend | undefined;
  weakest: SubjectTrend | undefined;
};

const round = (n: number) => Math.round(n * 10) / 10;

/** Rows (newest publication first) grouped per exam, with totals. Exempt
 * papers don't count; an absent paper counts as 0 of its full marks. */
export function overviewOf(rows: ApiResultRow[]): ResultOverview {
  const exams: ExamResult[] = [];
  for (const row of rows) {
    let exam = exams.find((item) => item.id === row.exam_id);
    if (!exam) {
      exam = { id: row.exam_id, name: row.exam_name, type: row.exam_type, publishedAt: row.published_at, section: sectionLabel(row.class_section_name), rows: [], obtained: 0, full: 0, percent: null, passed: 0, failed: 0, absent: 0 };
      exams.push(exam);
    }
    exam.rows.push(row);
    if (row.entry_status === "exempt") continue;
    exam.full += Number(row.full_marks);
    exam.obtained += Number(row.marks_obtained ?? 0);
    if (row.outcome === "pass") exam.passed += 1;
    else if (row.outcome === "fail") exam.failed += 1;
    else if (row.outcome === "absent") exam.absent += 1;
  }
  for (const exam of exams) exam.percent = exam.full ? round((exam.obtained / exam.full) * 100) : null;
  exams.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const scored = exams.filter((exam) => exam.percent !== null);
  const [latest, previous] = scored;
  const subjects = new Map<string, { id: string; code: string; name: string; sum: number; exams: number }>();
  for (const row of rows) {
    if (row.entry_status !== "entered" && row.entry_status !== "absent") continue;
    const item = subjects.get(row.subject_id) ?? { id: row.subject_id, code: row.subject_code, name: row.subject_name, sum: 0, exams: 0 };
    item.sum += (Number(row.marks_obtained ?? 0) / Number(row.full_marks)) * 100;
    item.exams += 1;
    subjects.set(row.subject_id, item);
  }
  const trends = [...subjects.values()].map((s) => ({ id: s.id, code: s.code, name: s.name, exams: s.exams, percent: round(s.sum / s.exams) })).sort((a, b) => b.percent - a.percent);
  const counted = exams.reduce((sum, exam) => sum + exam.passed + exam.failed + exam.absent, 0);
  return {
    exams,
    latest: exams[0],
    average: scored.length ? round(scored.reduce((sum, exam) => sum + (exam.percent ?? 0), 0) / scored.length) : null,
    best: scored.reduce<ExamResult | undefined>((best, exam) => (!best || (exam.percent ?? 0) > (best.percent ?? 0) ? exam : best), undefined),
    change: latest && previous ? round((latest.percent ?? 0) - (previous.percent ?? 0)) : null,
    passRate: counted ? round((exams.reduce((sum, exam) => sum + exam.passed, 0) / counted) * 100) : null,
    strongest: trends.length > 1 ? trends[0] : undefined,
    weakest: trends.length > 1 ? trends[trends.length - 1] : undefined,
  };
}

export const num = (value: number | string | null | undefined) => {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : String(round(n));
};

export const examTypeLabel: Record<NonNullable<ApiResultRow["exam_type"]>, string> = {
  annual: "Annual",
  half_yearly: "Half-yearly",
  term: "Term",
  test: "Class test",
  model_test: "Model test",
};
