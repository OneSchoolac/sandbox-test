import Avatar from "@/components/common/Avatar";
import AvatarFallback from "@/components/common/Avatar/AvatarFallback";
import { cn } from "@/lib/utils";
import { toneClass, type Tone } from "@/lib/tones";

type InitialsAvatarProps = {
  initials: string;
  tone?: Tone | "inverse";
  shape?: "circle" | "square";
  className?: string;
  /** For large avatars, e.g. "text-2xl". */
  fallbackClassName?: string;
};

export function InitialsAvatar({
  initials,
  tone = "neutral",
  shape = "circle",
  className,
  fallbackClassName,
}: InitialsAvatarProps) {
  const rounded = shape === "square" ? "rounded-md" : "rounded-full";

  return (
    <Avatar className={cn("size-9", rounded, className)}>
      <AvatarFallback
        className={cn(
          "text-xs font-semibold",
          rounded,
          tone === "inverse"
            ? "bg-foreground text-background"
            : tone === "neutral"
              ? "bg-muted text-foreground/80"
              : toneClass[tone],
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
