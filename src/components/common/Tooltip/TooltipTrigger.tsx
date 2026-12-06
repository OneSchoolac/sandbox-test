import { Trigger } from "@radix-ui/react-tooltip";

function TooltipTrigger({ ...props }: React.ComponentProps<typeof Trigger>) {
  return <Trigger data-slot="tooltip-trigger" {...props} />;
}

export default TooltipTrigger;
