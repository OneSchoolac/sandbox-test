import { StatusBadge } from "@/components/StatusBadge";
import { toneClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconAlertTriangle } from "@tabler/icons-react";
import { formatDate } from "../../shared/utils";
import { decidedLabel } from "../../YearEndPage/outcomes";
import type { DecisionTrail } from "./decisionTrail";

const outcomeKey = {
  promote: "promoted",
  promote_conditional: "promoted_conditional",
  repeat: "repeated",
  graduate: "graduated",
  transfer: "transferred",
  withdraw: "withdrawn",
} as const;

/** How, when, by whom and why a year ended the way it did (year-end decision trail). */
export function DecisionTrailBlock({
  trail,
  into,
}: {
  trail: DecisionTrail;
  /** Where the student went: the next placement's label. */
  into: string | null;
}) {
  const label = decidedLabel[outcomeKey[trail.decision]];
  const subjects = trail.notPassed
    .map((s) => (s.absent ? `${s.name} (absent)` : s.name))
    .join(", ");

  return (
    <div className="bg-muted/40 grid gap-1.5 rounded-lg px-3 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        {label && <StatusBadge tone={label.tone}>{label.label}</StatusBadge>}
        {into && <span className="text-muted-foreground">to {into}</span>}
      </div>

      {trail.exam && (
        <p>
          <span className="text-muted-foreground">Based on </span>
          {trail.exam.name}
          {trail.passed === true && (
            <span className={toneTextClass.success}> · passed</span>
          )}
          {trail.passed === false && (
            <span className="text-destructive">
              {" "}
              · not passed{subjects ? `: ${subjects}` : ""}
            </span>
          )}
        </p>
      )}
      {!trail.exam && (
        <p className="text-muted-foreground">No published exam that year.</p>
      )}

      <p className="text-muted-foreground">
        {trail.decidedOn
          ? `Decided ${formatDate(trail.decidedOn.slice(0, 10))}`
          : "Decided"}
        {trail.decidedBy ? (
          <>
            {" "}
            by <span className="text-foreground">{trail.decidedBy}</span>
          </>
        ) : trail.legacy ? (
          " · who decided wasn't recorded (decided before 15 Dec 2026)"
        ) : null}
      </p>

      {trail.note ? (
        <p>
          <span className="text-muted-foreground">
            {trail.decision === "promote_conditional"
              ? "Condition: "
              : "Reason: "}
          </span>
          {trail.note}
        </p>
      ) : (
        trail.againstResult && (
          <p
            className={cn(
              "flex items-start gap-1.5 rounded-md px-2 py-1.5",
              toneClass.warning
            )}
          >
            <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            {trail.decision === "repeat"
              ? "Kept back although the result was a pass. No reason was recorded."
              : "Promoted although the result was not a pass. No reason was recorded."}
          </p>
        )
      )}
    </div>
  );
}
