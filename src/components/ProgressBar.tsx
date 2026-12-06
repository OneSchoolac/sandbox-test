import { cn } from "@/lib/utils";

type ProgressBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** 0–100. */
  value: number;
  /** Accessible name; required because the bar has no visible label of its own. */
  label: string;
  size?: "sm" | "md";
};

/** Thin horizontal meter (feature adoption, subject usage, …). */
export function ProgressBar({
  value,
  label,
  size = "md",
  className,
  ...props
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "bg-muted overflow-hidden rounded-full",
        size === "sm" ? "h-1.5" : "h-2",
        className
      )}
      {...props}
    >
      <div
        className="bg-primary dark:bg-ring h-full rounded-full"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
