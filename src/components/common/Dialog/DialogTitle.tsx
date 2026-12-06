import { cn } from "@/lib/utils";
import { Title } from "@radix-ui/react-dialog";

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof Title>) {
  return (
    <Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}

export default DialogTitle;
