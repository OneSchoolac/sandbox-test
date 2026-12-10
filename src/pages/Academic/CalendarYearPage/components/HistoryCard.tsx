import { IconSpeakerphone } from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { formatDay } from "@/lib/dates";
import { useCalendarRevisions } from "@/api/hooks/useCalendar";
import type { ApiRevision } from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { QueryState } from "@/components/QueryState";
import { reasonLabel } from "@/pages/Academic/shared/calendar/utils";

type HistoryCardProps = {
  yearId: string;
  /** Shown when the Admin may publish notices. */
  onNotice?: (revision: ApiRevision) => void;
};

const actionWord = { create: "added", update: "changed", cancel: "cancelled", year_dates: "session dates" };

/** Every publish and amendment of a year, newest first (calendar_revision). */
export function HistoryCard({ yearId, onNotice }: HistoryCardProps) {
  const revisions = useCalendarRevisions(yearId);
  return (
    <Card className="gap-0 px-6 py-4 shadow-xs">
      <h2 className="text-lg font-semibold">History</h2>
      <QueryState query={revisions} label="the calendar history">
        <ul className="divide-y">
          {(revisions.data?.items ?? []).map((r) => {
            const counts = Object.entries(
              r.changes.reduce<Record<string, number>>((acc, c) => {
                acc[c.action] = (acc[c.action] ?? 0) + 1;
                return acc;
              }, {})
            )
              .map(([action, n]) =>
                action === "year_dates" ? actionWord.year_dates : `${n} ${actionWord[action as keyof typeof actionWord]}`
              )
              .join(", ");
            return (
              <li key={r.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {r.number === 0 ? "Published" : `Amendment r${r.number}`} · {reasonLabel(r.reason)}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {formatDay(r.published_at)}, {format(parseISO(r.published_at), "HH:mm")}
                    {r.reference && ` · Ref ${r.reference}`}
                    {counts && ` · ${counts}`}
                    {r.note && ` · ${r.note}`}
                  </p>
                </div>
                {onNotice && (
                  <Button variant="outline" size="sm" onClick={() => onNotice(r)}>
                    <IconSpeakerphone />
                    Draft notice
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </QueryState>
    </Card>
  );
}
