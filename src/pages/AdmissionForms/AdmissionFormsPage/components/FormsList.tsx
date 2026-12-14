import Card from "@/components/common/Card";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import type { AdmissionFormDefinition } from "@/types/formBuilder";
import { useMemo, useState } from "react";
import { formBadge } from "../store";
import { formSummary } from "../summary";

type FormsListProps = {
  forms: AdmissionFormDefinition[];
  selectedId: string;
  onSelect: (id: string) => void;
};

// Left list (Figma 02.00): click loads the form in the builder; search filters.
export function FormsList({ forms, selectedId, onSelect }: FormsListProps) {
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? forms.filter((form) => form.name.toLowerCase().includes(q))
      : forms;
  }, [forms, query]);

  return (
    <Card className="gap-2 p-3 shadow-xs">
      <SearchInput
        placeholder="Search forms"
        aria-label="Search forms"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ul className="flex flex-col gap-1" aria-label="Admission forms">
        {visible.map((form) => {
          const badge = formBadge(form);
          const selected = form.id === selectedId;

          return (
            <li key={form.id}>
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => onSelect(form.id)}
                className={cn(
                  "hover:bg-muted/60 focus-visible:ring-ring/50 flex w-full flex-col gap-1.5 rounded-lg border border-transparent px-3 py-3 text-left outline-none focus-visible:ring-[3px]",
                  selected && "border-ring/30 bg-ring/5 hover:bg-ring/5"
                )}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold">{form.name}</span>
                  <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                </span>
                <span className="text-muted-foreground text-xs">
                  {form.purpose === "readmission" && "Re-admission · "}
                  {formSummary(form)}
                </span>
              </button>
            </li>
          );
        })}
        {visible.length === 0 && (
          <li className="text-muted-foreground px-3 py-6 text-center text-sm">
            No forms match “{query}”.
          </li>
        )}
      </ul>
    </Card>
  );
}
