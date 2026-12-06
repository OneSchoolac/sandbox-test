import { Root as DialogRoot } from "@radix-ui/react-dialog";

function Sheet(props: React.ComponentProps<typeof DialogRoot>) {
  return <DialogRoot data-slot="sheet" {...props} />;
}

export default Sheet;
