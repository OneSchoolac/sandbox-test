import { Sub } from "@radix-ui/react-dropdown-menu";
import * as React from "react";

export default function DropdownMenuSub({
  ...props
}: React.ComponentProps<typeof Sub>) {
  return <Sub data-slot="dropdown-menu-sub" {...props} />;
}
