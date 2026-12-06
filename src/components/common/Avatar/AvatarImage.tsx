import { cn } from "@/lib/utils";
import { Image } from "@radix-ui/react-avatar";

function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof Image>) {
  return (
    <Image
      data-slot="avatar-image"
      className={cn("aspect-square size-full", className)}
      {...props}
    />
  );
}

export default AvatarImage;
