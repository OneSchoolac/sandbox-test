import { Portal } from "@radix-ui/react-dialog";

function DialogPortal({ ...props }: React.ComponentProps<typeof Portal>) {
  return <Portal data-slot="dialog-portal" {...props} />;
}

export default DialogPortal;
