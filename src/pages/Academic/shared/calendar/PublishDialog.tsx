import { IconAlertTriangle, IconCalendarCheck } from "@tabler/icons-react";
import { useState } from "react";
import { useCalendarCheck, usePublishYear } from "@/api/hooks/useCalendar";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

type PublishDialogProps = {
  year: Pick<ApiAcademicYear, "id" | "name">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Publish a draft calendar (revision 0). The server lists what to check first;
 * with warnings the Admin must tick that they've read them.
 */
export function PublishDialog({ year, open, onOpenChange }: PublishDialogProps) {
  const check = useCalendarCheck(year.id, open);
  const [acknowledged, setAcknowledged] = useState(false);
  const publish = usePublishYear({ onSuccess: () => onOpenChange(false) });
  const warnings = check.data?.warnings ?? [];
  const blocked = !check.data || (warnings.length > 0 && !acknowledged) || publish.isPending;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconCalendarCheck}
      title={`Publish the ${year.name} calendar`}
      description="Holidays and closures start to count for routines, My Today and Coming up. Later changes are recorded as amendments."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={blocked}
            onClick={() => publish.mutate({ id: year.id, acknowledge: warnings.length > 0 })}
          >
            {publish.isPending ? "Publishing…" : "Publish"}
          </Button>
        </>
      }
    >
      <QueryState query={check} label="the calendar check" loadingClassName="h-24">
        {check.data && (
          <div className="grid gap-4">
            <p className="text-sm">
              <span className="font-semibold tabular-nums">{check.data.school_days}</span> school days
              for everyone.
            </p>
            {warnings.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nothing to check. Ready to publish.</p>
            ) : (
              <>
                <ul className="grid gap-2" aria-label="Warnings">
                  {warnings.map((warning) => (
                    <li
                      key={`${warning.kind}-${warning.exam_id ?? ""}`}
                      className="flex items-start gap-2 rounded-lg border p-3 text-sm"
                    >
                      <IconAlertTriangle
                        className={cn("mt-0.5 size-4 shrink-0", toneTextClass.warning)}
                        aria-hidden
                      />
                      {warning.message}
                    </li>
                  ))}
                </ul>
                <CheckboxField
                  checked={acknowledged}
                  onCheckedChange={setAcknowledged}
                  label="I've checked these and want to publish anyway"
                />
              </>
            )}
          </div>
        )}
      </QueryState>
    </DialogShell>
  );
}
