import type { MarkChangePart, MarkChangeValue } from "@/api/services/assessmentsService";

export const partLabel: Record<MarkChangePart, string> = {
  written: "Written",
  mcq: "MCQ",
  practical: "Practical",
  total: "Total",
  entry_status: "Attendance",
};

export function valueLabel(value: MarkChangeValue | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value === "absent") return "Absent";
  if (value === "exempt") return "Exempt";
  return String(Number(value));
}

/** Query keys every result-workflow change can affect. */
export const resultWorkflowKeys = [["assessments"], ["teacher-results"], ["exam-change-requests"], ["paper-scripts"], ["school-notifications"]] as const;
