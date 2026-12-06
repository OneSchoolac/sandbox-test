import { cn } from "@/lib/utils";
import { Description } from "@radix-ui/react-dialog";

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof Description>) {
  return (
    <Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export default DialogDescription;
