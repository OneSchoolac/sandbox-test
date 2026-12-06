import { cn } from "@/lib/utils";
import { Description as DialogDescription } from "@radix-ui/react-dialog";

export function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  return (
    <DialogDescription
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}
