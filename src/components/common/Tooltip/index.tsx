import TooltipProvider from "@/components/common/Tooltip/TooltipProvider";
import { Root } from "@radix-ui/react-tooltip";
import type { ComponentProps } from "react";

function Tooltip({ ...props }: ComponentProps<typeof Root>) {
  return (
    <TooltipProvider>
      <Root data-slot="tooltip" {...props} />
    </TooltipProvider>
  );
}

export default Tooltip;
