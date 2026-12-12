import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  addApplicationNote,
  listApplicationNotes,
  type ApplicationDetail,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Textarea } from "@/components/common/Textarea";
import { QueryState } from "@/components/QueryState";
import { formatDhaka } from "@/utils/dhakaTime";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Panel } from "./Panel";

/** Internal notes (never shown to the family). */
export function NotesPanel({
  applicationId,
  canWrite,
}: {
  applicationId: string;
  canWrite: boolean;
}) {
  const [note, setNote] = useState("");
  const notes = useQuery({
    queryKey: ["admissions", applicationId, "notes"],
    queryFn: () => listApplicationNotes(applicationId),
  });
  const add = useSchoolMutation({
    mutationFn: () => addApplicationNote(applicationId, note.trim()),
    invalidate: [["admissions", applicationId, "notes"]],
    success: () => "Note added",
    onSuccess: () => setNote(""),
  });
  return (
    <Panel title="Internal notes">
      <QueryState query={notes} label="notes" loadingClassName="h-16">
        {notes.data?.items.length ? (
          <ul className="grid gap-3">
            {notes.data.items.map((item, index) => (
              <li key={index} className="border-b pb-3 text-sm last:border-0">
                <p className="whitespace-pre-wrap">{item.body}</p>
                <span className="text-muted-foreground text-xs">
                  {formatDhaka(item.created_at)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">No notes yet.</p>
        )}
      </QueryState>
      {canWrite && (
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add.mutate();
          }}
        >
          <Textarea
            aria-label="Add a note"
            placeholder="Add a note for the admission desk"
            maxLength={4000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            className="w-fit"
            disabled={add.isPending || !note.trim()}
          >
            Add note
          </Button>
        </form>
      )}
    </Panel>
  );
}

const actionLabel: Record<string, string> = {
  status_changed: "Status changed",
  edited: "Edited",
  opened: "Opened",
  converted: "Enrolled as a student",
};

/** Who changed what, oldest first. */
export function HistoryPanel({
  events,
  label,
}: {
  events: ApplicationDetail["events"];
  label: (code: string) => string;
}) {
  return (
    <Panel title="History">
      <ol className="grid gap-2">
        {events.map((event, index) => (
          <li key={index} className="text-sm">
            <span className="font-medium">
              {actionLabel[event.action] ?? event.action}
              {event.to_status && event.action === "status_changed"
                ? ` → ${label(event.to_status)}`
                : ""}
            </span>
            {event.reason && (
              <span className="text-muted-foreground"> · {event.reason}</span>
            )}
            <span className="text-muted-foreground block text-xs">
              {formatDhaka(event.created_at)}
            </span>
          </li>
        ))}
        {!events.length && (
          <li className="text-muted-foreground text-sm">Nothing yet.</li>
        )}
      </ol>
    </Panel>
  );
}
