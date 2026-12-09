import type { ApiClash, ApiWarning } from "@/api/services/routineService";
import { toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconDoor,
  IconLoader2,
  IconUser,
  IconUsersGroup,
} from "@tabler/icons-react";

const clashIcon = { teacher: IconUser, room: IconDoor, section: IconUsersGroup };

type ClashNotesProps = {
  clashes: ApiClash[];
  warnings?: ApiWarning[];
  /** Still checking the latest input. */
  checking?: boolean;
  /** Show the green "no clashes" line once a check has run. */
  checked?: boolean;
};

/**
 * Live result of the clash check. Clashes are red and block saving; warnings
 * are amber and only inform. Announced politely to screen readers.
 */
export function ClashNotes({ clashes, warnings = [], checking, checked }: ClashNotesProps) {
  return (
    <div aria-live="polite" className="grid gap-2">
      {checking && (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <IconLoader2 className="size-4 animate-spin" aria-hidden />
          Checking for clashes…
        </p>
      )}
      {!checking && clashes.length > 0 && (
        <div role="alert" className={cn("rounded-lg border p-3", toneSurfaceClass.danger)}>
          <p className={cn("mb-1.5 text-sm font-semibold", toneTextClass.danger)}>
            Can’t save: {clashes.length === 1 ? "this clashes" : `${clashes.length} clashes`}
          </p>
          <ul className="grid gap-1.5 text-sm">
            {clashes.map((clash) => {
              const Icon = clashIcon[clash.kind];
              return (
                <li key={`${clash.kind}-${clash.entry_id}`} className="flex gap-2">
                  <Icon className={cn("mt-0.5 size-4 shrink-0", toneTextClass.danger)} aria-hidden />
                  <span>{clash.message}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {!checking && warnings.length > 0 && (
        <div className={cn("rounded-lg border p-3", toneSurfaceClass.warning)}>
          <p className={cn("mb-1.5 text-sm font-semibold", toneTextClass.warning)}>
            Worth a look (you can still save)
          </p>
          <ul className="grid gap-1.5 text-sm">
            {warnings.map((warning) => (
              <li key={warning.message} className="flex gap-2">
                <IconAlertTriangle
                  className={cn("mt-0.5 size-4 shrink-0", toneTextClass.warning)}
                  aria-hidden
                />
                <span>{warning.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!checking && checked && clashes.length === 0 && warnings.length === 0 && (
        <p className={cn("flex items-center gap-2 text-sm", toneTextClass.success)}>
          <IconCircleCheck className="size-4" aria-hidden />
          No clashes. Teacher, room and class are all free.
        </p>
      )}
    </div>
  );
}
