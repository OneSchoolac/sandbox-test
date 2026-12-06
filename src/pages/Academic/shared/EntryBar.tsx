import { toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { entryTone } from "./utils";

/** Marks-entry meter: green when done, blue in progress, orange when behind. */
export function EntryBar({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  const tone = entryTone(value);
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-muted h-1.5 min-w-16 flex-1 overflow-hidden rounded-full"
      >
        <div
          className={cn(
            "h-full rounded-full",
            tone === "brand" ? "bg-ring" : toneDotClass[tone]
          )}
          // 0% still shows a dot, as in the design.
          style={{ width: `${value === 0 ? 2 : value}%` }}
        />
      </div>
      <span className="w-10 text-right text-sm font-semibold tabular-nums">
        {value}%
      </span>
    </div>
  );
}
