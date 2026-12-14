import type { TabulationRow } from "@/api/services/assessmentsService";

type SubjectStats = {
  code: string;
  name: string;
  grades: Record<string, number>;
  absent: number;
  sat: number;
  passed: number;
  failed: number;
  passRate: number | null;
};

const percent = (part: number, whole: number) =>
  whole ? Math.round((part * 1000) / whole) / 10 : null;

/** Class figures from the tabulation rows shown (one section or the whole class). */
export function analyse(rows: TabulationRow[]) {
  const decided = rows.filter((row) => row.outcome !== "pending");
  const passedRows = decided.filter((row) => row.outcome === "pass");
  const gpas = passedRows
    .map((row) => row.result.gpa)
    .filter((value): value is number => value !== null)
    .map(Number);
  const subjects = new Map<string, SubjectStats>();
  const gradeOrder = new Map<string, number>();
  for (const row of rows) {
    for (const subject of row.result.subjects) {
      const stats = subjects.get(subject.code) ?? {
        code: subject.code,
        name: subject.name,
        grades: {},
        absent: 0,
        sat: 0,
        passed: 0,
        failed: 0,
        passRate: null,
      };
      subjects.set(subject.code, stats);
      if (subject.entry_status === "absent") {
        stats.absent += 1;
        stats.failed += 1;
      } else if (subject.entry_status === "entered") {
        stats.sat += 1;
        if (subject.passed) stats.passed += 1;
        else if (subject.passed === false) stats.failed += 1;
        if (subject.grade) {
          stats.grades[subject.grade] = (stats.grades[subject.grade] ?? 0) + 1;
          // Higher grade points first; letter-only grades keep the order they appear in.
          const rank = -(subject.grade_point === null
            ? -gradeOrder.size
            : Number(subject.grade_point));
          if (!gradeOrder.has(subject.grade))
            gradeOrder.set(subject.grade, rank);
        }
      }
    }
  }
  const list = [...subjects.values()].map((stats) => ({
    ...stats,
    passRate: percent(stats.passed, stats.sat + stats.absent),
  }));
  const mostFailed =
    list
      .filter((stats) => stats.failed > 0)
      .sort((a, b) => b.failed - a.failed)[0] ?? null;
  const failed = decided
    .filter((row) => row.outcome === "fail")
    .map((row) => ({
      row,
      subjects: row.result.subjects
        .filter((s) => s.passed === false || s.entry_status === "absent")
        .map((s) => s.name),
    }));
  return {
    decided: decided.length,
    pending: rows.length - decided.length,
    passed: passedRows.length,
    passRate: percent(passedRows.length, decided.length),
    gpa5: gpas.filter((value) => value >= 5).length,
    averageGpa: gpas.length
      ? gpas.reduce((sum, value) => sum + value, 0) / gpas.length
      : null,
    grades: [...gradeOrder.entries()]
      .sort((a, b) => a[1] - b[1])
      .map(([grade]) => grade),
    subjects: list,
    mostFailed,
    failed,
  };
}
