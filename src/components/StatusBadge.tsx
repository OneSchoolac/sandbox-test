import Badge from "@/components/common/Badge";
import { cn } from "@/lib/utils";
import { toneClass, toneDotClass, type Tone } from "@/lib/tones";

type StatusBadgeProps = React.ComponentProps<typeof Badge> & {
  tone?: Tone;
  dot?: boolean;
};

export function StatusBadge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <Badge
      className={cn(
        "gap-1.5 rounded-full border-transparent px-2.5 font-semibold",
        toneClass[tone],
        className
      )}
      {...props}
    >
      {dot && (
        <span className={cn("size-1.5 rounded-full", toneDotClass[tone])} />
      )}
      {children}
    </Badge>
  );
}
