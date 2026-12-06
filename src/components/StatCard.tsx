import Card from "@/components/common/Card";
import { cn } from "@/lib/utils";
import { toneClass, type Tone } from "@/lib/tones";

type StatCardProps = {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  /** Optional icon tile next to the label. */
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  className?: string;
};

/** KPI tile: label (+ icon tile), big value, one supporting line. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}: StatCardProps) {
  return (
    <Card className={cn("gap-3.5 p-5 shadow-xs", className)}>
      <div className="flex min-h-8 items-center gap-2">
        <p className="text-muted-foreground flex-1 text-sm font-medium">
          {label}
        </p>
        {Icon && (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md",
              toneClass[tone]
            )}
          >
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <div className="text-3xl font-bold tracking-tight tabular-nums">
        {value}
      </div>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </Card>
  );
}
