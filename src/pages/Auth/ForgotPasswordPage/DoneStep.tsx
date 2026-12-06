import Button from "@/components/common/Button";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import { IconCircleCheck } from "@tabler/icons-react";

type DoneStepProps = {
  title: string;
  body: string;
  button: string;
  onContinue: () => void;
  className?: string;
};

// Figma 00.07; also ends the in-app "Forgot current password?" dialog.
export function DoneStep({
  title,
  body,
  button,
  onContinue,
  className,
}: DoneStepProps) {
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-xl",
          toneClass.success
        )}
      >
        <IconCircleCheck className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="text-muted-foreground text-sm">{body}</p>
      </div>
      <Button size="lg" className="h-11 w-full" onClick={onContinue}>
        {button}
      </Button>
    </div>
  );
}
