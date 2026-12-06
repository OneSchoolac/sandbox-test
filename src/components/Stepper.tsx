import { cn } from "@/lib/utils";
import { IconCheck } from "@tabler/icons-react";
import { Fragment } from "react";

/** Numbered progress for multi-step dialogs: done ✓ · current · upcoming. */
export function Stepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <ol className="flex items-center gap-3" aria-label="Progress">
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <Fragment key={label}>
            {index > 0 && (
              <li
                aria-hidden
                className={cn(
                  "hidden h-0.5 flex-1 rounded-full sm:block",
                  index <= current ? "bg-ring" : "bg-border"
                )}
              />
            )}
            <li
              aria-current={active ? "step" : undefined}
              className="flex shrink-0 items-center gap-2"
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                  done || active
                    ? "bg-ring text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {done ? <IconCheck className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-sm font-semibold",
                  // On phones only the current step keeps its label.
                  !active && "text-muted-foreground max-sm:hidden"
                )}
              >
                {label}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
