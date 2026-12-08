import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { DEFAULT_SECTION_NAME } from "@/utils/sections";
import { IconPlus, IconX } from "@tabler/icons-react";
import { useState } from "react";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const NAMED = ["Boys", "Girls"];

type SectionNamesInputProps = {
  value: string[];
  onChange: (names: string[]) => void;
  /** Names already used by this class (e.g. existing sections). */
  taken?: string[];
};

/** Free section names as chips: type a name, or take a suggestion. */
export function SectionNamesInput({
  value,
  onChange,
  taken = [],
}: SectionNamesInputProps) {
  const [draft, setDraft] = useState("");
  const used = new Set([...value, ...taken].map((name) => name.toLowerCase()));
  const nextLetter = [...LETTERS].find(
    (letter) => !used.has(letter.toLowerCase())
  );
  const suggestions = [nextLetter, ...NAMED].filter(
    (name): name is string => !!name && !used.has(name.toLowerCase())
  );

  const name = draft.trim();
  const clash = used.has(name.toLowerCase());
  const reserved = name.toLowerCase() === DEFAULT_SECTION_NAME.toLowerCase();
  const canAdd = name.length > 0 && name.length <= 60 && !clash && !reserved;

  const add = (next: string) => {
    onChange([...value, next]);
    setDraft("");
  };

  return (
    <div className="grid gap-3">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((section) => (
            <span
              key={section}
              className="border-ring/40 bg-ring/10 text-ring flex h-8 max-w-full items-center gap-1 rounded-full border pr-1 pl-3 text-sm font-semibold"
            >
              <span className="truncate">{section}</span>
              <button
                type="button"
                className="hover:bg-ring/15 focus-visible:ring-ring/50 flex size-6 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
                onClick={() =>
                  onChange(value.filter((item) => item !== section))
                }
              >
                <IconX className="size-3.5" />
                <span className="sr-only">Remove section {section}</span>
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          maxLength={60}
          placeholder="Section name, e.g. A, Boys, Morning"
          aria-label="New section name"
          aria-invalid={clash || reserved || undefined}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (canAdd) add(name);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={!canAdd}
          onClick={() => add(name)}
        >
          <IconPlus />
          Add
        </Button>
      </div>
      {(clash || reserved) && (
        <p className="text-destructive text-xs">
          {reserved
            ? `“${DEFAULT_SECTION_NAME}” is reserved for classes without sections`
            : "This class already has a section with that name"}
        </p>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-xs">Suggestions:</span>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-full"
              onClick={() => add(suggestion)}
            >
              <IconPlus />
              {suggestion}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
