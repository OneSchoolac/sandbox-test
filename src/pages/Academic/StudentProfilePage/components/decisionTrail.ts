import type {
  ApiEnrollment,
  ApiResultRow,
  YearEndOutcome,
} from "@/api/services/schoolService";

/** Stored outcome → the decision the year-end screen offered. */
const DECISION_OF: Record<string, YearEndOutcome> = {
  promoted: "promote",
  promoted_conditional: "promote_conditional",
  repeated: "repeat",
  graduated: "graduate",
};

export type DecisionTrail = {
  decision: YearEndOutcome;
  /** The exam the decision rests on, with the subjects not passed in it. */
  exam: { id: string; name: string } | null;
  passed: boolean | null;
  notPassed: { name: string; absent: boolean }[];
  /** The decision goes against the result (promoted on a fail, kept back on a pass). */
  againstResult: boolean;
  decidedOn: string | null;
  decidedBy: string | null;
  note: string | null;
  /** Made before who/why were recorded (2026-12-15): only the date and result are known. */
  legacy: boolean;
};

/** The exam a year's decision rests on: the API's pick, else the year's latest published annual (else latest) exam. */
function examFor(enrollment: ApiEnrollment, results: ApiResultRow[]) {
  const id = enrollment.decision?.basis?.exam_id;
  const ofYear = results.filter(
    (row) => row.academic_year_id === enrollment.academic_year_id
  );
  if (id) return ofYear.filter((row) => row.exam_id === id);
  const latest = (rows: ApiResultRow[]) => {
    const top = [...rows].sort((a, b) =>
      (b.published_at ?? "").localeCompare(a.published_at ?? "")
    )[0];
    return top ? rows.filter((row) => row.exam_id === top.exam_id) : [];
  };
  const annual = latest(ofYear.filter((row) => row.exam_type === "annual"));
  return annual.length ? annual : latest(ofYear);
}

export function decisionTrail(
  enrollment: ApiEnrollment,
  results: ApiResultRow[] | undefined
): DecisionTrail | null {
  const decision = enrollment.outcome
    ? DECISION_OF[enrollment.outcome]
    : undefined;
  if (!decision) return null;
  const trail = enrollment.decision ?? null;
  const basis = trail?.basis ?? null;

  const rows = results ? examFor(enrollment, results) : [];
  const notPassed = rows
    .filter((row) => row.outcome === "fail" || row.outcome === "absent")
    .map((row) => ({
      name: row.subject_name,
      absent: row.outcome === "absent",
    }));
  // The stored result wins: marks may have been corrected since the decision.
  const passed = basis?.result
    ? basis.result === "fail"
      ? false
      : basis.result === "pass"
        ? true
        : null
    : rows.length
      ? notPassed.length === 0
      : null;

  const suggested =
    basis?.suggested ??
    (passed === false ? "repeat" : passed === true ? "promote" : undefined);
  const againstResult =
    (suggested === "repeat" &&
      (decision === "promote" || decision === "graduate")) ||
    (suggested === "promote" && decision === "repeat");

  return {
    decision,
    exam: basis?.exam_id
      ? { id: basis.exam_id, name: basis.exam_name ?? "Exam" }
      : rows[0]
        ? { id: rows[0].exam_id, name: rows[0].exam_name }
        : null,
    passed,
    notPassed,
    againstResult,
    decidedOn: trail?.decided_at ?? enrollment.ended_on,
    decidedBy: trail?.decided_by?.name ?? null,
    note: trail?.note ?? null,
    legacy: !trail,
  };
}
