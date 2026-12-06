import { cn } from "@/lib/utils";

/** Standard page body inside the private shell (padding, vertical rhythm, container). */
function Page({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page"
      className={cn(
        "@container/main flex flex-1 flex-col gap-6 px-4 pt-6 pb-12 md:px-10 md:pt-8",
        className
      )}
      {...props}
    />
  );
}

export default Page;
