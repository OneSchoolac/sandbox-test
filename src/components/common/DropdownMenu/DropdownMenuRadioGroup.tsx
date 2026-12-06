import { RadioGroup } from "@radix-ui/react-dropdown-menu";
import * as React from "react";

export default function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof RadioGroup>) {
  return <RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}
