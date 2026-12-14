import { IconAward, IconChevronRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { StatusBadge } from "@/components/StatusBadge";
import type { FinishItem } from "./utils";

/**
 * "Finish today": work the teacher can actually complete, from data that
 * exists. Only exam papers for now (attendance isn't planned).
 */
export function FinishToday({ items }: { items: FinishItem[] }) {
  if (!items.length) return null;

  return (
    <section className="bg-card rounded-xl border" aria-labelledby="finish-today">
      <div className="border-b px-5 py-4">
        <h2 id="finish-today" className="font-semibold">
          To finish
        </h2>
        <p className="text-muted-foreground mt-0.5 text-sm">Exam papers waiting on you.</p>
      </div>
      <ul className="divide-y">
        {items.slice(0, 5).map((item) => (
          <li key={item.key}>
            <Link
              to="/marks-entry"
              className="hover:bg-muted/50 focus-visible:ring-ring/50 flex items-center gap-3 px-5 py-3 text-sm outline-none focus-visible:ring-[3px]"
            >
              <IconAward className="text-muted-foreground size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.text}</span>
                <span className="text-muted-foreground block">{item.why}</span>
              </span>
              <StatusBadge tone={item.tone}>{item.label}</StatusBadge>
              <IconChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
