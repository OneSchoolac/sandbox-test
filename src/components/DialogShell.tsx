import Dialog from "@/components/common/Dialog";
import DialogContent from "@/components/common/Dialog/DialogContent";
import DialogDescription from "@/components/common/Dialog/DialogDescription";
import DialogFooter from "@/components/common/Dialog/DialogFooter";
import DialogHeader from "@/components/common/Dialog/DialogHeader";
import DialogTitle from "@/components/common/Dialog/DialogTitle";
import { cn } from "@/lib/utils";
import { toneClass, type Tone } from "@/lib/tones";

const sizeClass = {
  sm: "sm:max-w-lg",
  md: "sm:max-w-xl",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-3xl",
} as const;

type DialogShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Optional icon tile left of the title (confirmations, notices). */
  icon?: React.ComponentType<{ className?: string }>;
  iconTone?: Tone;
  size?: keyof typeof sizeClass;
  /** Buttons for the bordered footer. */
  footer: React.ReactNode;
  /** When set, body + footer become a <form> so Enter submits. */
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  children?: React.ReactNode;
};

/** Standard modal layout: header, scrollable body, bordered footer. */
export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  iconTone = "brand",
  size = "md",
  footer,
  onSubmit,
  children,
}: DialogShellProps) {
  const body = (
    <>
      {children && (
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          {children}
        </div>
      )}
      <DialogFooter className="border-t px-6 py-4">{footer}</DialogFooter>
    </>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-xl p-0",
          sizeClass[size]
        )}
      >
        <DialogHeader className="flex-row items-start gap-4 px-6 pt-6 pr-12 pb-5 text-left">
          {Icon && (
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full",
                toneClass[iconTone]
              )}
            >
              <Icon className="size-5" />
            </span>
          )}
          <div className="flex flex-col gap-1.5">
            <DialogTitle className="text-xl leading-tight font-bold">
              {title}
            </DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : (
              // Radix warns when a dialog has no description.
              <DialogDescription className="sr-only">{title}</DialogDescription>
            )}
          </div>
        </DialogHeader>
        {onSubmit ? (
          <form
            noValidate
            onSubmit={onSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            {body}
          </form>
        ) : (
          body
        )}
      </DialogContent>
    </Dialog>
  );
}
