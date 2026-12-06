import { Root } from "@radix-ui/react-dialog";

function Dialog({ ...props }: React.ComponentProps<typeof Root>) {
  return <Root data-slot="dialog" {...props} />;
}

export default Dialog;
