import { IconAlertTriangle, IconChartArrows } from "@tabler/icons-react";
import { useState } from "react";
import type { CalendarImpact } from "@/api/services/calendarService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatDate } from "@/pages/Academic/shared/calendar/utils";
import { effectWord, impactLine } from "../utils";

type ImpactDialogProps = {
  impact: CalendarImpact;
  /** "Save change" / "Cancel entry". */
  action: string;
  pending: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

/**
 * What one change to a published calendar moves (phase 2 amendment preview):
 * school days per audience, days that change, and exams, cover and past dates
 * that need an explicit confirmation. Nothing is moved automatically.
 */
export function ImpactDialog({ impact, action, pending, onConfirm, onOpenChange }: ImpactDialogProps) {
  const [confirmed, setConfirmed] = useState(false);
  const blocked = pending || (impact.needs_confirmation && !confirmed);
  const shown = impact.days.slice(0, 12);
  // Classes and shifts that move exactly like everyone are folded into one line.
  const everyone = impact.summary.find((r) => r.key === "everyone");
  const same = (r: CalendarImpact["summary"][number]) =>
    !!everyone &&
    r.school_days_lost === everyone.school_days_lost &&
    r.school_days_gained === everyone.school_days_gained &&
    r.days_changed === everyone.days_changed;
  const groups = impact.summary.filter((r) => r.key.startsWith("level:") || r.key.startsWith("bell:"));
  const folded = groups.length > 0 && groups.every(same);
  const rows = folded ? impact.summary.filter((r) => !groups.includes(r)) : impact.summary;

  return (
    <DialogShell
      open
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconChartArrows}
      title="Check the impact"
      description={`What this change moves between ${formatDate(impact.from)} and ${formatDate(impact.to)}. Families, routines and My Today follow it once saved.`}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Back
          </Button>
          <Button size="lg" disabled={blocked} onClick={onConfirm}>
            {pending ? "Saving…" : action}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 text-sm">
        <section aria-label="School days">
          <h3 className="mb-2 text-sm font-semibold">School days</h3>
          <ul className="divide-y rounded-lg border">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="font-medium">{row.label}</span>
                <span className="text-muted-foreground tabular-nums">{impactLine(row)}</span>
              </li>
            ))}
            {folded && (
              <li className="text-muted-foreground px-3 py-2">
                Every class and shift ({groups.length}): the same as everyone
              </li>
            )}
          </ul>
        </section>

        {shown.length > 0 && (
          <section aria-label="Days that change">
            <h3 className="mb-2 text-sm font-semibold">Days that change for everyone</h3>
            <ul className="grid gap-1 sm:grid-cols-2">
              {shown.map((d) => (
                <li key={d.date} className="tabular-nums">
                  {formatDate(d.date)}: {effectWord[d.before]} → <strong>{effectWord[d.after]}</strong>
                </li>
              ))}
            </ul>
            {impact.days.length > shown.length && (
              <p className="text-muted-foreground mt-1">and {impact.days.length - shown.length} more</p>
            )}
          </section>
        )}

        {(impact.exams.length > 0 || impact.cover.length > 0 || impact.past_dates.length > 0) && (
          <section aria-label="Needs attention" className="grid gap-2">
            <h3 className="text-sm font-semibold">Needs attention</h3>
            {impact.exams.map((x) => (
              <Warning key={x.id}>
                {x.name} has papers on newly closed days: {x.dates.map(formatDate).join(", ")}. Move the exam
                in Exams if needed; it is not moved automatically.
              </Warning>
            ))}
            {impact.cover.length > 0 && (
              <Warning>
                {impact.cover.length} arranged cover{" "}
                {impact.cover.length === 1 ? "falls" : "fall"} on newly closed days (
                {[...new Set(impact.cover.map((c) => formatDate(c.date)))].join(", ")}). It is kept; review it
                on the cover sheet.
              </Warning>
            )}
            {impact.past_dates.length > 0 && (
              <Warning>
                Changes past days ({impact.past_dates.map(formatDate).join(", ")}). Anything recorded on them
                is kept.
              </Warning>
            )}
            <CheckboxField
              checked={confirmed}
              onCheckedChange={setConfirmed}
              label="I've checked these and want to save the change"
            />
          </section>
        )}
      </div>
    </DialogShell>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border p-3">
      <IconAlertTriangle className={cn("mt-0.5 size-4 shrink-0", toneTextClass.warning)} aria-hidden />
      <span>{children}</span>
    </p>
  );
}
