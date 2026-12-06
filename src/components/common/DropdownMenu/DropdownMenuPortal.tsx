import { Portal } from "@radix-ui/react-dropdown-menu";
import * as React from "react";

export default function DropdownMenuPortal({
  ...props
}: React.ComponentProps<typeof Portal>) {
  return <Portal data-slot="dropdown-menu-portal" {...props} />;
}
