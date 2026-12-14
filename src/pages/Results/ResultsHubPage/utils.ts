import type {
  EntryProgressRow,
  ExamClass,
  TabulationRow,
} from "@/api/services/assessmentsService";
import type { Tone } from "@/lib/tones";
import { formatDate } from "@/pages/Academic/shared/utils";
import {
  IconCircleCheck,
  IconCircleDashed,
  IconClockHour4,
  IconSend,
} from "@tabler/icons-react";

export type HubTab = "sheet" | "analysis" | "checks";

/** The four steps a class goes through, in the order an admin cares about them. */
export type ClassStep = "ready" | "waiting" | "published" | "closed";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** Where a class stands: marks entry → submitted → published. */
export const classState = (
  item: ExamClass
): {
  step: ClassStep;
  tone: Tone;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
} => {
  if (item.published_at)
    return {
      step: "published",
      tone: "success",
      label: `Published ${formatDate(item.published_at)}`,
      icon: IconCircleCheck,
    };
  if (!item.result)
    return {
      step: "closed",
      tone: "neutral",
      label: "Marks entry not open",
      icon: IconCircleDashed,
    };
  if (item.result.ready)
    return {
      step: "ready",
      tone: "brand",
      label: "Ready to publish",
      icon: IconSend,
    };
  if (item.result.pending_required)
    return {
      step: "waiting",
      tone: "warning",
      label: `${plural(item.result.pending_required, "mark")} missing`,
      icon: IconClockHour4,
    };
  return {
    step: "waiting",
    tone: "warning",
    label: `${plural(item.result.unsubmitted_required, "paper")} not submitted`,
    icon: IconClockHour4,
  };
};

/** Required papers of one class that still hold up publishing, worst first. */
export const blockingPapers = (
  progress: EntryProgressRow[],
  classLevelId: string
) =>
  progress
    .filter(
      (row) =>
        row.class_level_id === classLevelId &&
        row.required &&
        row.paper_status !== "submitted"
    )
    .sort(
      (a, b) =>
        a.percent - b.percent ||
        a.class_section_name.localeCompare(b.class_section_name) ||
        a.subject_name.localeCompare(b.subject_name)
    );

export type OutcomeFilter = "all" | "pass" | "fail" | "pending";

export const outcomeCounts = (rows: TabulationRow[]) => ({
  all: rows.length,
  pass: rows.filter((row) => row.outcome === "pass").length,
  fail: rows.filter((row) => row.outcome === "fail").length,
  pending: rows.filter((row) => row.outcome === "pending").length,
});

/** Name, student ID or exact roll; then the outcome filter. */
export const filterRows = (
  rows: TabulationRow[],
  search: string,
  outcome: OutcomeFilter
) => {
  const q = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (outcome === "all" || row.outcome === outcome) &&
      (!q ||
        row.name.toLowerCase().includes(q) ||
        (row.admission_number ?? "").toLowerCase().includes(q) ||
        String(row.roll_number ?? "") === q)
  );
};
