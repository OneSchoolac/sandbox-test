import type { EntryProgressRow, ExamDetail, MarkChangeRequest, PaperStatus } from "@/api/services/assessmentsService";

export { partLabel, valueLabel } from "@/components/ResultWorkflow/labels";
import type { Tone } from "@/lib/tones";
import { placeName } from "@/utils/sections";

export const paperStatusLabel: Record<PaperStatus, { label: string; tone: Tone }> = {
  not_started: { label: "Not started", tone: "danger" },
  draft: { label: "Draft", tone: "warning" },
  submitted: { label: "Submitted", tone: "success" },
  reopened: { label: "Reopened", tone: "purple" },
};

export const changeStatusTone: Record<MarkChangeRequest["status"], Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "neutral",
};

export const paperKey = (row: Pick<EntryProgressRow, "class_section_id" | "subject_id">) => `${row.class_section_id}:${row.subject_id}`;

export const paperName = (row: Pick<EntryProgressRow, "class_level_name" | "class_section_name" | "subject_name">) =>
  `${placeName(row.class_level_name, row.class_section_name)} · ${row.subject_name}`;

/** A paper the admin can reopen: a submitted one, or (after publication) any
 * paper not already open. Teachers still edit unsubmitted papers themselves
 * while marks entry is open. */
export const canReopen = (exam: Pick<ExamDetail, "status">, row: Pick<EntryProgressRow, "paper_status" | "total">) =>
  row.total > 0 && row.paper_status !== "reopened" && (row.paper_status === "submitted" || exam.status === "published");

/** Submit (lock) is possible once every student has a mark, absent or exempt:
 * a draft while marks entry is open, or a reopened paper. An admin locks a
 * draft for its teacher; a reopen they cancel instead. */
export const canLock = (exam: Pick<ExamDetail, "status">, row: Pick<EntryProgressRow, "paper_status" | "total" | "entered">, actor: "admin" | "teacher") => {
  if (row.total === 0 || row.entered < row.total) return false;
  if (row.paper_status === "draft") return exam.status === "marks_entry";
  return actor === "teacher" && row.paper_status === "reopened";
};

/** A teacher asks for a change on a locked paper (or the locked rows of a
 * partial reopen). */
export const canRequestChange = (exam: Pick<ExamDetail, "status">, row: Pick<EntryProgressRow, "paper_status" | "total">) =>
  row.total > 0 && (row.paper_status === "submitted" || row.paper_status === "reopened" || exam.status === "published");
