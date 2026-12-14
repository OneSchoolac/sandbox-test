import type { SubmitResult } from "@/api/services/admissionPublicService";
import Button from "@/components/common/Button";
import { useLocale } from "@/hooks/useLocale";
import { toneTextClass } from "@/lib/tones";
import {
  IconCheck,
  IconCircleCheck,
  IconCopy,
  IconPrinter,
  IconSearch,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { applyCopy } from "../shared/copy";

type SubmittedProps = {
  slug: string;
  result: SubmitResult;
  className?: string;
  onAnother: () => void;
};

type CopyableNumberProps = {
  value: string;
  hint: string;
  copiedText: string;
};

/** Click to copy, with a short "copied" bubble. Prints as plain text. */
function CopyableNumber({ value, hint, copiedText }: CopyableNumberProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // No clipboard access (e.g. plain http): select it for manual copying.
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  const Icon = copied ? IconCheck : IconCopy;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={copyValue}
        title={hint}
        aria-label={`${hint}: ${value}`}
        className="group bg-muted hover:bg-muted/70 focus-visible:ring-ring flex cursor-pointer items-center gap-3 rounded-lg px-5 py-3 transition outline-none focus-visible:ring-2 motion-safe:active:scale-95 print:cursor-auto"
      >
        <span
          ref={text}
          className="font-mono text-2xl font-bold tracking-wider sm:text-3xl"
        >
          {value}
        </span>
        <Icon
          key={String(copied)}
          aria-hidden
          className={`motion-safe:animate-in motion-safe:zoom-in-50 size-5 shrink-0 duration-200 print:hidden ${
            copied
              ? toneTextClass.success
              : "text-muted-foreground group-hover:text-foreground"
          }`}
        />
      </button>

      {/* Always mounted so screen readers announce the change. */}
      <div
        role="status"
        className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 print:hidden"
      >
        {copied && (
          <span className="bg-foreground text-background motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 motion-safe:slide-in-from-bottom-2 flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-md duration-300">
            <IconCheck aria-hidden className="size-3.5" />
            {copiedText}
          </span>
        )}
      </div>
    </div>
  );
}

/** Application number and what to do next (pilot D2). Printable. */
export function Submitted({
  slug,
  result,
  className,
  onAnother,
}: SubmittedProps) {
  const copy = applyCopy[useLocale()].done;

  return (
    <div className="grid gap-4">
      <section
        data-print-root
        className="bg-card grid justify-items-center gap-3 rounded-xl border p-6 text-center sm:p-8"
      >
        <IconCircleCheck className="text-ring size-12" />
        <h2 className="text-xl font-bold">{copy.title}</h2>
        <p className="text-muted-foreground text-sm">{copy.number}</p>
        <CopyableNumber
          value={result.application_number}
          hint={copy.copyHint}
          copiedText={copy.copied}
        />
        {className && <p className="font-semibold">{className}</p>}
        <p className="max-w-md text-sm">{copy.keep}</p>
        <p className="text-muted-foreground max-w-md text-sm">{copy.sms}</p>
      </section>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <Button variant="outline" size="lg" onClick={() => window.print()}>
          <IconPrinter />
          {copy.print}
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link to="/apply/$slug/status" params={{ slug }}>
            <IconSearch />
            {copy.status}
          </Link>
        </Button>
        <Button variant="ghost" size="lg" onClick={onAnother}>
          {copy.another}
        </Button>
      </div>
    </div>
  );
}
