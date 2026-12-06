import { Close as DialogClose } from "@radix-ui/react-dialog";

export function SheetClose(props: React.ComponentProps<typeof DialogClose>) {
  return <DialogClose data-slot="sheet-close" {...props} />;
}
