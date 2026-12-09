import { IconQuote } from "@tabler/icons-react";
import type { Quote } from "./quotes";

/** Quote of the day: original first, translation beneath. */
export function QuoteCard({ quote }: { quote: Quote }) {
  return (
    <figure className="bg-muted/40 relative rounded-xl border p-5 sm:p-6">
      <IconQuote className="text-muted-foreground/40 absolute top-4 right-4 size-8" aria-hidden />
      <blockquote className="grid gap-2 pr-8">
        <p lang={quote.lang} className="text-lg leading-relaxed font-medium text-balance">
          {quote.text}
        </p>
        <p lang={quote.lang === "bn" ? "en" : "bn"} className="text-muted-foreground text-sm leading-relaxed">
          {quote.translation}
        </p>
      </blockquote>
      <figcaption className="text-muted-foreground mt-3 text-xs">
        — {quote.author} <span className="opacity-80">· {quote.source}</span>
      </figcaption>
    </figure>
  );
}
