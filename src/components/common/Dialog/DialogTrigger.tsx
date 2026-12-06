import { Trigger } from "@radix-ui/react-dialog";

function DialogTrigger({ ...props }: React.ComponentProps<typeof Trigger>) {
  return <Trigger data-slot="dialog-trigger" {...props} />;
}

export default DialogTrigger;
