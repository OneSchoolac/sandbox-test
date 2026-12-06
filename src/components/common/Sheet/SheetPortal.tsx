import { Portal as DialogPortal } from "@radix-ui/react-dialog";

export function SheetPortal(props: React.ComponentProps<typeof DialogPortal>) {
  return <DialogPortal data-slot="sheet-portal" {...props} />;
}
