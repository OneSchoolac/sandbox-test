import { Close } from "@radix-ui/react-dialog";

function DialogClose({ ...props }: React.ComponentProps<typeof Close>) {
  return <Close data-slot="dialog-close" {...props} />;
}

export default DialogClose;
