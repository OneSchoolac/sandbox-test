import { cn } from "@/lib/utils";
import { List } from "@radix-ui/react-tabs";

function TabsList({ className, ...props }: React.ComponentProps<typeof List>) {
  return (
    <List
      data-slot="tabs-list"
      className={cn(
        "bg-muted text-muted-foreground inline-flex h-9 w-fit items-center justify-center rounded-lg p-[3px]",
        className
      )}
      {...props}
    />
  );
}

export default TabsList;
