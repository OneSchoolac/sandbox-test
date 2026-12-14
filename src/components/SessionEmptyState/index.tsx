import { useMe } from "@/api/hooks/useMe";
import Button from "@/components/common/Button";
import { Mascot } from "@/components/Mascot";
import { highlightSessionPicker, useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";
import { IconArrowUpRight } from "@tabler/icons-react";
import type { ReactNode } from "react";

/**
 * Empty state for pages that follow the top-bar session picker (Students,
 * Classes, Exams…). Pip points up at the picker: the data may simply live in
 * another session. One click switches to another session; "Where?" makes the
 * picker glow. Use only when nothing is filtered (a filtered empty list is the
 * filter's doing, not the session's).
 */
export function SessionEmptyState({
  what,
  description,
  action,
  className,
}: {
  /** Plural noun: "students", "exams", "classes". */
  what: string;
  /** What to do in this session (e.g. how to add the first one). */
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { data: me } = useMe();
  const session = useSession();
  // The picker is in the admin/staff top bar only; elsewhere, no session talk.
  const hasPicker =
    (me?.role === "admin" || me?.role === "staff") && session.years.length > 1;
  const shown = session.year;
  const others = session.years.filter((year) => year.id !== shown?.id);
  // Current first (the way back), then the nearest years.
  const shortcuts = [
    ...others.filter((year) => year.is_current),
    ...others.filter((year) => !year.is_current),
  ].slice(0, 3);

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 px-6 py-10 text-center sm:flex-row sm:items-start sm:justify-center sm:text-left",
        className
      )}
    >
      <Mascot pose={hasPicker ? "point" : "wave"} size="md" />
      <div className="grid max-w-md gap-3">
        <div
          className="bg-card relative rounded-2xl border px-4 py-3 shadow-xs"
          role="status"
        >
          <p className="font-semibold">
            {shown
              ? `I couldn't find any ${what} in ${shown.name}.`
              : `No ${what} yet.`}
          </p>
          {hasPicker && (
            <p className="text-muted-foreground mt-0.5 text-sm">
              Looking for another year's {what}? Switch the session at the top,
              or jump straight there:
            </p>
          )}
        </div>
        {hasPicker && (
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            {shortcuts.map((year) => (
              <Button
                key={year.id}
                size="sm"
                variant="outline"
                onClick={() => session.setYearId(year.id)}
              >
                {year.is_current ? `Current: ${year.name}` : year.name}
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={highlightSessionPicker}>
              <IconArrowUpRight />
              Where's the switcher?
            </Button>
          </div>
        )}
        {description && (
          <p className="text-muted-foreground text-sm">{description}</p>
        )}
        {action && (
          <div className="flex justify-center sm:justify-start">{action}</div>
        )}
      </div>
    </div>
  );
}
