import { cn } from "@/lib/utils";
import { Separator } from "@radix-ui/react-dropdown-menu";
import * as React from "react";

export default function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="dropdown-menu-separator"
      className={cn("bg-border -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}
