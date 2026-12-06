import { Trigger as DialogTrigger } from "@radix-ui/react-dialog";

export function SheetTrigger(
  props: React.ComponentProps<typeof DialogTrigger>
) {
  return <DialogTrigger data-slot="sheet-trigger" {...props} />;
}
