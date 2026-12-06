import { cn } from "@/lib/utils";
import { Root } from "@radix-ui/react-toggle";
import type { VariantProps } from "class-variance-authority";
import { toggleVariants } from "./utils";

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof Root> & VariantProps<typeof toggleVariants>) {
  return (
    <Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export default Toggle;
