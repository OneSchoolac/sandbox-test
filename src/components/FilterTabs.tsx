import Tabs from "@/components/common/Tabs";
import TabsList from "@/components/common/Tabs/TabsList";
import TabsTrigger from "@/components/common/Tabs/TabsTrigger";

export type FilterTab<T extends string> = {
  value: T;
  label: string;
  count?: React.ReactNode;
};

type FilterTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  items: FilterTab<T>[];
  className?: string;
};

/** Segmented status filter with optional counts (e.g. "All 136 · Active 128"). */
export function FilterTabs<T extends string>({
  value,
  onValueChange,
  items,
  className,
}: FilterTabsProps<T>) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      className={className}
    >
      <TabsList className="h-10 max-w-full justify-start overflow-x-auto p-1">
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            className="text-muted-foreground data-[state=active]:text-foreground h-8 flex-none px-3 font-semibold"
          >
            {item.label}
            {item.count !== undefined && (
              <span className="text-muted-foreground font-medium tabular-nums">
                {item.count}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
