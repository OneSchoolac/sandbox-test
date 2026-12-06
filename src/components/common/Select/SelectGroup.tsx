import { Group } from "@radix-ui/react-select";

export function SelectGroup(props: React.ComponentProps<typeof Group>) {
  return <Group data-slot="select-group" {...props} />;
}
