import { cn } from "@/lib/utils";

export function ProfileTabs({
  label,
  tabs,
  activeTab,
  enabledTabs,
  onSelect,
}: {
  label: string;
  tabs: string[];
  activeTab: string;
  enabledTabs: string[];
  onSelect: (tab: string) => void;
}) {
  return <nav aria-label={label} className="flex gap-7 overflow-x-auto border-t px-6">
    {tabs.map((tab) => {
      const enabled = enabledTabs.includes(tab);
      const active = activeTab === tab;
      return <button key={tab} type="button" aria-current={active ? "page" : undefined} aria-disabled={!enabled} disabled={!enabled}
        title={enabled ? undefined : "Coming soon"}
        onClick={() => onSelect(tab)}
        className={cn(
          "shrink-0 -mb-px border-b-2 py-3.5 text-sm font-semibold whitespace-nowrap",
          active ? "border-ring text-ring" : "border-transparent text-muted-foreground",
          !enabled && "cursor-not-allowed opacity-60"
        )}>{tab}</button>;
    })}
  </nav>;
}
