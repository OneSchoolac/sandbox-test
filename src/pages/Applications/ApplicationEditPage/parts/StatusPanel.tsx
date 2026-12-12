import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  changeApplicationStatus,
  type AdmissionStatus,
  type ApplicationDetail,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { formatDhaka } from "@/utils/dhakaTime";
import { useState } from "react";
import { StatusChangeDialog } from "../../shared/StatusChangeDialog";
import { describeSms, smsSkipped, statusTone } from "../../shared/utils";
import { Panel } from "./Panel";

type StatusPanelProps = {
  application: ApplicationDetail & {
    scheduled_at?: string | null;
    venue?: string | null;
  };
  statuses: AdmissionStatus[];
  writable: boolean;
};

const smsKind: Record<string, string> = {
  submitted: "Application received",
  test: "Called for test",
  meeting: "Called for meeting",
  accepted: "Accepted",
  rejected: "Not selected",
};

/** Status, the test/meeting schedule (D12) and the guardian SMS log (D8). */
export function StatusPanel({
  application: a,
  statuses,
  writable,
}: StatusPanelProps) {
  const [open, setOpen] = useState(false);
  const label = (code: string) =>
    statuses.find((status) => status.code === code)?.label ?? code;
  const change = useSchoolMutation({
    mutationFn: (input: {
      status: string;
      scheduled_at: string | null;
      venue: string | null;
    }) =>
      changeApplicationStatus(a.id, input.status, "", {
        scheduled_at: input.scheduled_at,
        venue: input.venue,
      }),
    invalidate: [["admissions"]],
    success: (result) =>
      ["Status updated", describeSms(result.notification)]
        .filter(Boolean)
        .join(" · "),
    onSuccess: () => setOpen(false),
  });
  const messages = a.messages ?? [];

  return (
    <Panel
      title="Status"
      actions={
        writable && (
          <Button size="sm" onClick={() => setOpen(true)}>
            Change status
          </Button>
        )
      }
    >
      <div className="grid gap-2">
        <StatusBadge tone={statusTone(a.status)} dot className="w-fit">
          {label(a.status)}
        </StatusBadge>
        {(a.scheduled_at || a.venue) && (
          <p className="text-sm">
            <span className="text-muted-foreground">Scheduled: </span>
            {[a.scheduled_at && formatDhaka(a.scheduled_at), a.venue]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </div>
      {messages.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            SMS to guardian
          </h3>
          <ul className="grid gap-2">
            {messages.map((message, index) => (
              <li key={index} className="grid gap-0.5 text-sm">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    {smsKind[message.kind] ?? message.kind}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      message.status === "sent"
                        ? "text-muted-foreground"
                        : message.status === "queued"
                          ? "text-muted-foreground"
                          : "text-destructive"
                    )}
                  >
                    {message.status === "sent"
                      ? `Sent ${formatDhaka(message.sent_at ?? message.created_at)}`
                      : message.status === "queued"
                        ? "Sending…"
                        : message.status === "failed"
                          ? "Not sent: the SMS provider failed"
                          : `Not sent: ${smsSkipped[message.error ?? ""] ?? message.error}`}
                  </span>
                </span>
                <span className="text-muted-foreground text-xs">
                  {message.body}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && (
        <StatusChangeDialog
          open
          onOpenChange={setOpen}
          target={a.application_number}
          statuses={statuses}
          initialStatus={a.status === "converted" ? "" : a.status}
          pending={change.isPending}
          onConfirm={(input) => change.mutate(input)}
        />
      )}
    </Panel>
  );
}
