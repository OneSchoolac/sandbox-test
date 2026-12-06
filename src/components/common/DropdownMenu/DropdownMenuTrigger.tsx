import { Trigger } from "@radix-ui/react-dropdown-menu";

export function DropdownMenuTrigger(
  props: React.ComponentProps<typeof Trigger>
) {
  return <Trigger data-slot="dropdown-menu-trigger" {...props} />;
}
