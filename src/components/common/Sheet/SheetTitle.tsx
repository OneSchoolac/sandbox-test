import { cn } from "@/lib/utils";
import { Title as DialogTitle } from "@radix-ui/react-dialog";

export function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogTitle>) {
  return (
    <DialogTitle
      data-slot="sheet-title"
      className={cn("text-foreground font-semibold", className)}
      {...props}
    />
  );
}
