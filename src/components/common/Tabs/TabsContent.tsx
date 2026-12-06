import { cn } from "@/lib/utils";
import { Content } from "@radix-ui/react-tabs";

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof Content>) {
  return (
    <Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export default TabsContent;
