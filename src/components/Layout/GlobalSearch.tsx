import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { IconSearch } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ConsoleSearchResult } from "./consoles/type";
import { useTranslation } from "react-i18next";

type GlobalSearchProps = {
  placeholder: string;
  search: (query: string) => ConsoleSearchResult[];
};

// Figma 01.01 · Top search → results dropdown. Combobox: ↑↓ to move,
// Enter to open, Esc to close, ⌘K / Ctrl+K to focus from anywhere.
export function GlobalSearch({ placeholder, search }: GlobalSearchProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => search(query), [search, query]);
  const showPanel = open && query.trim().length > 0;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const select = (result: ConsoleSearchResult | undefined) => {
    if (!result) return;
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    navigate({ href: result.href });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(results[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative w-full max-w-105 min-w-0">
      <IconSearch className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={t("search.label")}
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-activedescendant={
          showPanel && results[active] ? `${listId}-${active}` : undefined
        }
        aria-autocomplete="list"
        placeholder={placeholder}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="border-input bg-muted/50 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-md border pr-12 pl-10 text-sm outline-none focus-visible:ring-[3px]"
      />
      <kbd className="bg-background text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-md border px-1.5 text-xs sm:inline">
        ⌘K
      </kbd>

      {showPanel && (
        <div
          // Keep focus in the input while clicking a result.
          onMouseDown={(event) => event.preventDefault()}
          className="bg-popover text-popover-foreground absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border shadow-lg sm:w-140"
        >
          <p className="text-muted-foreground px-4 pt-3 pb-1 text-xs">
            {results.length === 0
              ? t("search.none", { query: query.trim() })
              : t("search.count", { count: results.length, query: query.trim() })}
          </p>
          <ul
            id={listId}
            role="listbox"
            aria-label={t("search.results")}
            className="p-1.5"
          >
            {results.map((result, index) => (
              <li
                key={result.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => select(result)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5",
                  index === active && "bg-muted"
                )}
              >
                <InitialsAvatar
                  initials={result.initials}
                  tone={result.tone}
                  shape="square"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {result.title}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {result.subtitle}
                  </p>
                </div>
                <StatusBadge>{result.kind}</StatusBadge>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground hidden gap-5 border-t px-4 py-2.5 text-xs sm:flex">
            <span>{t("search.move")}</span>
            <span>{t("search.open")}</span>
            <span>{t("search.close")}</span>
          </p>
        </div>
      )}
    </div>
  );
}
