import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { useSession, useSessionPickerHighlight } from "@/hooks/useSession";
import { cn } from "@/lib/utils";
import { IconCalendarStats } from "@tabler/icons-react";

const statusLabel = {
  draft: "Draft",
  published: "",
  closed: "Closed",
} as const;

function yearNote(year: {
  is_current: boolean;
  status: keyof typeof statusLabel;
}) {
  return year.is_current ? "Current" : statusLabel[year.status];
}

/**
 * Top-bar session picker (Admin console). Every academic page follows it; a
 * session other than the current one is highlighted so it isn't missed.
 */
export function SessionPicker() {
  const session = useSession();
  const highlighted = useSessionPickerHighlight();
  if (!session.year || session.years.length === 0) return null;
  return (
    <Select value={session.year.id} onValueChange={session.setYearId}>
      <SelectTrigger
        aria-label="Session shown on academic pages"
        className={cn(
          "h-9 gap-2 font-medium transition-shadow",
          highlighted && "ring-ring/60 ring-4 motion-safe:animate-pulse",
          !session.isCurrent &&
            "border-ring/50 bg-ring/10 text-ring [&_svg:not([class*='text-'])]:text-ring"
        )}
      >
        <IconCalendarStats className="size-4" />
        <span>
          <span className="text-muted-foreground hidden font-normal sm:inline">
            Session{" "}
          </span>
          {session.year.name}
        </span>
        {!session.isCurrent && (
          <span className="hidden text-xs font-normal sm:inline">
            · not current
          </span>
        )}
      </SelectTrigger>
      <SelectContent align="end">
        {session.years.map((year) => (
          <SelectItem key={year.id} value={year.id}>
            <span className="flex w-full items-center gap-3">
              <span className="font-medium">{year.name}</span>
              {yearNote(year) && (
                <span className="text-muted-foreground ml-auto text-xs">
                  {yearNote(year)}
                </span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
