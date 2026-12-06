import { Input } from "@/components/common/Input";
import { cn } from "@/lib/utils";
import { IconSearch } from "@tabler/icons-react";

type SearchInputProps = Omit<React.ComponentProps<typeof Input>, "type">;

export function SearchInput({ className, ...props }: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <IconSearch className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2" />
      <Input type="search" className="h-9.5 pl-10" {...props} />
    </div>
  );
}
