import type { YearEndOverview } from "@/api/services/schoolService";
import Card from "@/components/common/Card";
import { ProgressBar } from "@/components/ProgressBar";
import { cn } from "@/lib/utils";
import { sectionLabel } from "@/utils/sections";
import { IconCheck } from "@tabler/icons-react";

type Props = {
  classes: YearEndOverview["classes"];
  selected?: string;
  onSelect: (sectionId: string) => void;
};

/** Classes and sections of the year with how many students are decided. */
export function ClassProgress({ classes, selected, onSelect }: Props) {
  if (!classes.length) return null;
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <ul className="divide-y">
        {classes.map((item) => (
          <li key={item.class_level_id} className="py-2">
            <div className="flex items-baseline justify-between gap-2 px-4 pt-1">
              <span className="text-sm font-semibold">{item.name}</span>
              <span className="text-muted-foreground text-xs">
                {item.default_outcome === "graduate"
                  ? "Graduates"
                  : item.next_class_name
                    ? `→ ${item.next_class_name}`
                    : ""}
              </span>
            </div>
            <ul className="mt-1">
              {item.sections.map((section) => {
                const decided = section.total - section.undecided;
                const done = section.total > 0 && section.undecided === 0;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(section.id)}
                      aria-current={
                        selected === section.id ? "true" : undefined
                      }
                      className={cn(
                        "hover:bg-muted/60 focus-visible:ring-ring/50 grid w-full gap-1.5 px-4 py-2 text-left outline-none focus-visible:ring-2",
                        selected === section.id && "bg-ring/10"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          {item.uses_sections
                            ? (sectionLabel(section.name) ?? section.name)
                            : "Whole class"}
                        </span>
                        <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
                          {done && <IconCheck className="text-ring size-3.5" />}
                          {decided}/{section.total}
                        </span>
                      </span>
                      <ProgressBar
                        size="sm"
                        value={
                          section.total ? (decided * 100) / section.total : 0
                        }
                        label={`${item.name} ${section.name}: ${decided} of ${section.total} decided`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </Card>
  );
}
