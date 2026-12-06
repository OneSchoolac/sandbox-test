import { cn } from "@/lib/utils";
import { ScrollUpButton } from "@radix-ui/react-select";
import { ChevronUpIcon } from "lucide-react";

export function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof ScrollUpButton>) {
  return (
    <ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </ScrollUpButton>
  );
}
