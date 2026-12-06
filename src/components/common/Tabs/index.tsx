import { cn } from "@/lib/utils";
import { Root } from "@radix-ui/react-tabs";

function Tabs({ className, ...props }: React.ComponentProps<typeof Root>) {
  return (
    <Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

export default Tabs;
