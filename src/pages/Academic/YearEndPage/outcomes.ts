import type { YearEndOutcome } from "@/api/services/schoolService";
import type { Tone } from "@/lib/tones";

export const OUTCOMES: { value: YearEndOutcome; label: string }[] = [
  { value: "promote", label: "Promote" },
  { value: "promote_conditional", label: "Promote on condition" },
  { value: "repeat", label: "Keep back" },
  { value: "graduate", label: "Graduate" },
  { value: "transfer", label: "Left (TC)" },
  { value: "withdraw", label: "Withdrawn" },
];

/** Outcomes that place the student in a class next year. */
export const MOVES: YearEndOutcome[] = [
  "promote",
  "promote_conditional",
  "repeat",
];

/** Decided placements: their stored outcome or status, for labels. */
export const decidedLabel: Record<string, { label: string; tone: Tone }> = {
  promoted: { label: "Promoted", tone: "success" },
  promoted_conditional: { label: "Promoted on condition", tone: "warning" },
  repeated: { label: "Kept back", tone: "danger" },
  graduated: { label: "Graduated", tone: "brand" },
  transferred: { label: "Left (TC)", tone: "neutral" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
  completed: { label: "Completed", tone: "neutral" },
};

/**
 * Mirrors the API rule: a reason is required when the decision goes against
 * the result (promoting a failed student, keeping back one who passed) and for
 * "promote on condition", where the reason is the condition.
 */
export function needsReason(
  outcome: YearEndOutcome,
  suggested: YearEndOutcome | undefined
) {
  if (outcome === "promote_conditional") return true;
  if (suggested === "repeat")
    return outcome === "promote" || outcome === "graduate";
  return (
    (suggested === "promote" || suggested === "graduate") &&
    outcome === "repeat"
  );
}
