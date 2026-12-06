import { Group } from "@radix-ui/react-dropdown-menu";
import * as React from "react";

export default function DropdownMenuGroup({
  ...props
}: React.ComponentProps<typeof Group>) {
  return <Group data-slot="dropdown-menu-group" {...props} />;
}
