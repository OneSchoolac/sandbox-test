import { IconPencil } from "@tabler/icons-react";
import type { ApiCalendarEntry } from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import {
  audienceLabel,
  formatRange,
  kindMeta,
  sourceOptions,
} from "@/pages/Academic/shared/calendar/utils";

type EntryListProps = {
  entries: ApiCalendarEntry[];
  /** Show the Edit button (Admin, year not closed). */
  onEdit?: (entry: ApiCalendarEntry) => void;
  empty?: React.ReactNode;
  className?: string;
};

/** Calendar entries as rows: type chip, dates, audience, source. */
export function EntryList({ entries, onEdit, empty, className }: EntryListProps) {
  if (!entries.length) {
    return (
      <p className={cn("text-muted-foreground px-1 py-6 text-center text-sm", className)}>
        {empty ?? "No entries."}
      </p>
    );
  }
  return (
    <ul className={cn("divide-y", className)}>
      {entries.map((entry) => {
        const meta = kindMeta[entry.kind];
        const source = sourceOptions.find((s) => s.value === entry.source)?.label;
        return (
          <li key={entry.id} className="flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{entry.title}</span>
                <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                {entry.is_tentative && (
                  <StatusBadge tone="neutral" className="border-muted-foreground/50 border-dashed">
                    Tentative
                  </StatusBadge>
                )}
                {entry.state === "cancelled" && <StatusBadge tone="danger">Cancelled</StatusBadge>}
              </div>
              {entry.title_bn && (
                <p className="text-muted-foreground text-sm" lang="bn">
                  {entry.title_bn}
                </p>
              )}
              <p className="text-muted-foreground mt-0.5 text-sm">
                <span className="tabular-nums">{formatRange(entry.starts_on, entry.ends_on)}</span>
                {" · "}
                {audienceLabel(entry)}
                {source && ` · ${source}`}
                {entry.bell_schedule && ` · ${entry.bell_schedule.name}`}
                {entry.reference && ` · Ref ${entry.reference}`}
              </p>
            </div>
            {onEdit && entry.state === "active" && (
              <Button variant="ghost" size="icon" className="size-8" onClick={() => onEdit(entry)}>
                <IconPencil />
                <span className="sr-only">Edit {entry.title}</span>
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
